/* js/nitrous/p06.js — radio queue rows, drag + transport buttons
   SPLIT PART 6 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
        if (!rListEl || rQueueEl.hidden) return;
        const isDeck = queueTab === 'deck';
        const arr = isDeck ? TRACKS : albumQueue;
        const collectedSet = new Set(songDiscs.filter((d) => d.collected).map((d) => d.n));
        rListEl.innerHTML = arr.map((item, i) => {
          const isCur = isDeck
            ? (!activeCustomTitle && i === trackIdx)
            : (activeCustomTitle === item.title);
          const got = !isDeck && collectedSet.has(item.n);
          return `
            <div class="mg-dt-qrow ${isCur ? 'is-cur' : ''} ${got ? 'is-got' : ''}" draggable="true" data-qi="${i}">
              <span class="mg-dt-qrow__grip" title="Drag to reorder">::</span>
              <span class="mg-dt-qrow__num">${pad2(i + 1)}</span>
              <button type="button" class="mg-dt-qrow__play" data-qplay="${i}">
                <strong>${item.title}</strong>
                <small>${isDeck ? item.sub : (got ? 'COLLECTED · ' : '') + item.feat}</small>
              </button>
              <span class="mg-dt-qrow__mv">
                <button type="button" data-qmv="${i}" data-qdir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up" title="Move song up">UP</button>
                <button type="button" data-qmv="${i}" data-qdir="1" ${i === arr.length - 1 ? 'disabled' : ''} aria-label="Move down" title="Move song down">DN</button>
              </span>
            </div>
          `;
        }).join('');

        rListEl.querySelectorAll('[data-qplay]').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.getAttribute('data-qplay'));
            radioPlaying = true;
            dtSfx('tick');
            if (isDeck) {
              trackIdx = idx;
              mountTrackIframe();
            } else {
              const al = albumQueue[idx];
              if (al) mountTrackIframe(al.audioKey || al.yt, al.title, `TRACK ${al.n} · ${al.feat}`);
            }
          });
        });
        rListEl.querySelectorAll('[data-qmv]').forEach((b) => {
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(b.getAttribute('data-qmv'));
            const dir = Number(b.getAttribute('data-qdir'));
            moveSongItem(queueTab, idx, idx + dir);
          });
        });
        rListEl.querySelectorAll('.mg-dt-qrow').forEach((row) => {
          row.addEventListener('dragstart', (e) => {
            dragSrcIdx = Number(row.getAttribute('data-qi'));
            row.classList.add('is-dragging');
            try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragSrcIdx)); } catch {}
          });
          row.addEventListener('dragover', (e) => {
            e.preventDefault();
            row.classList.add('is-over');
          });
          row.addEventListener('dragleave', () => row.classList.remove('is-over'));
          row.addEventListener('drop', (e) => {
            e.preventDefault();
            row.classList.remove('is-over');
            const dst = Number(row.getAttribute('data-qi'));
            if (dragSrcIdx >= 0 && dst >= 0 && dragSrcIdx !== dst) {
              moveSongItem(queueTab, dragSrcIdx, dst);
            }
            dragSrcIdx = -1;
          });
          row.addEventListener('dragend', () => {
            row.classList.remove('is-dragging');
            dragSrcIdx = -1;
          });
        });
      }

      function toggleRadioQueue(forceOpen) {
        const next = typeof forceOpen === 'boolean' ? forceOpen : rQueueEl.hidden;
        rQueueEl.hidden = !next;
        radioEl.classList.toggle('is-open', next);
        rQueueBtn.classList.toggle('is-active', next);
        if (next) renderRadioQueue();
        dtSfx('tick');
      }

      radioEl.querySelector('[data-r="prev"]').addEventListener('click', () => {
        trackIdx = (trackIdx - 1 + TRACKS.length) % TRACKS.length;
        dtSfx('tick');
        mountTrackIframe();
      });
      radioEl.querySelector('[data-r="next"]').addEventListener('click', () => {
        trackIdx = (trackIdx + 1) % TRACKS.length;
        dtSfx('tick');
        mountTrackIframe();
      });
      rPlayBtn.addEventListener('click', () => {
        radioPlaying = !radioPlaying;
        dtSfx('tick');
        mountTrackIframe();
      });
      rQueueBtn.addEventListener('click', () => toggleRadioQueue());

      radioEl.querySelectorAll('[data-qtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          queueTab = btn.getAttribute('data-qtab') || 'deck';
          radioEl.querySelectorAll('[data-qtab]').forEach((b) => b.classList.toggle('is-active', b === btn));
          renderRadioQueue();
          dtSfx('tick');
        });
      });
      radioEl.querySelectorAll('[data-qact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-qact');
          if (act === 'shuffle') {
            const arr = queueTab === 'deck' ? TRACKS : albumQueue;
            const curKey = queueTab === 'deck' && TRACKS[trackIdx] ? TRACKS[trackIdx].key : null;
            for (let i = arr.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            if (queueTab === 'deck') {
              if (curKey) trackIdx = Math.max(0, TRACKS.findIndex((x) => x.key === curKey));
              saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
            } else {
              saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
              syncHighwayDiscOrder();
            }
            renderRadioQueue();
            dtSfx('tick');
          } else if (act === 'reset') {
            if (queueTab === 'deck') {
              TRACKS = DEFAULT_TRACKS.map((x) => ({ ...x }));
              trackIdx = 0;
              saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
              mountTrackIframe();
            } else {
              albumQueue = DEFAULT_ALBUM_16.map((x) => ({ ...x }));
              saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
              syncHighwayDiscOrder();
              renderRadioQueue();
            }
            dtSfx('tick');
          } else if (act === 'snap') {
            radioEl.classList.remove('is-custom-pos');
            radioEl.style.left = '';
            radioEl.style.top = '';
            radioEl.style.right = '';
            radioEl.style.bottom = '';
            try { localStorage.removeItem(STORE_RADIO_POS); } catch {}
            dtSfx('tick');
          }
        });
      });

      // Drag handle to move floating radio pill anywhere inside viewport!
      let radioDragging = false, rDragOffX = 0, rDragOffY = 0;
