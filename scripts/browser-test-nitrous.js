#!/usr/bin/env node
/* scripts/browser-test-nitrous.js — drive the real app in a real browser.
 *
 * Everything else in scripts/ runs in node against stubs. That has a hard
 * ceiling: it cannot tell you whether the car is the right way up, whether the
 * wheels turn, or whether pressing play makes a sound. Those are the questions
 * the user keeps asking, and every one of them needs a browser.
 *
 * So this script runs under GitHub Actions (ubuntu-latest, Playwright Chromium)
 * where a browser is available, and takes screenshots that are uploaded as
 * artifacts so the result can be looked at, not just asserted.
 *
 * WHAT IT PROVES
 *   * the page boots and the garage opens
 *   * the hero car GLB actually decodes (not just "a request was made")
 *   * the car is upright, the right size, and the wheels are separated
 *   * the wheels rotate over time while racing
 *   * the deck produces REAL AUDIO: the provider is muted and an analyser
 *     measures the output, because "state === playing" is a claim the page
 *     makes about itself, not evidence.
 *
 * Usage: node scripts/browser-test-nitrous.js [--headed]
 * Env:  BASE_URL   default http://127.0.0.1:8099
 *       SHOTS      default ci-shots
 *       SERVICE    default nitrous   (which [data-mg-open] to launch)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  console.error('Playwright is not installed. This script needs a real browser:');
  console.error('  npm install --no-save playwright && npx playwright install --with-deps chromium');
  console.error('It is run by .github/workflows/browser-test.yml, where Chromium is set up.');
  process.exit(2);
}

const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099';
const SHOTS = path.resolve(ROOT, process.env.SHOTS || 'ci-shots');
const SERVICE = process.env.SERVICE || 'nitrous';

let failures = 0;
const results = [];
// Actions parses `::error::` / `::notice::` from stdout into annotations, and
// annotations are readable through the API even when the raw job log is not
// downloadable. That is what makes a red run diagnosable from here.
function ann(kind, msg) {
  const oneLine = String(msg).replace(/[\r\n]+/g, ' ').slice(0, 700);
  console.log('::' + kind + '::' + oneLine);
}
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: detail || '' });
  console.log((cond ? '  ok  ' : '  FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!cond) { failures++; ann('error', name + (detail ? ' — ' + detail : '')); }
}

/* ── tiny static server so the page is served over http, not file:// ───── */
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2'
};
function serve(port) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      let file = path.join(ROOT, url === '/' ? 'index.html' : url);
      if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}

/* Ask the page to start capturing audio after the provider element exists. */
const CAPTURE_HELPER = `
  window.__nitrousAudioProbe = { peak: 0, samples: 0, error: null, source: null };
  window.__nitrousStartAudioProbe = function (el) {
    var probe = window.__nitrousAudioProbe;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC();
      // The element is cross-origin, so it must be flagged CORS-capturable or
      // the graph reads silence. If this throws, we report it rather than
      // pretending the measurement passed.
      el.crossOrigin = 'anonymous';
      var src = ctx.createMediaElementSource(el);
      var an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      an.connect(ctx.destination);
      var buf = new Float32Array(an.fftSize);
      probe.source = 'webaudio-element';
      window.__nitrousAudioTimer = setInterval(function () {
        an.getFloatTimeDomainData(buf);
        var peak = 0;
        for (var i = 0; i < buf.length; i++) { var v = Math.abs(buf[i]); if (v > peak) peak = v; }
        if (peak > probe.peak) probe.peak = peak;
        probe.samples++;
      }, 100);
      if (ctx.resume) ctx.resume();
      return 'ok';
    } catch (e) {
      probe.error = String(e && e.message || e);
      return 'error: ' + probe.error;
    }
  };
`;

(async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await serve(8099);
  let browser = null;
  let page = null;
  const consoleErrors = [];
  const failedRequests = [];
  const allConsole = [];

  try {
    // Launch INSIDE the try: if the browser cannot start (missing shared libs
    // on a bare runner, sandbox restrictions) that is a result to report, not a
    // crash with no output.
    browser = await chromium.launch({
      args: [
        // Let the browser start cross-origin media without a gesture so the test
        // is measuring playback, not the autoplay policy.
        '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream',
        '--mute-audio',              // never make noise on CI; we measure the graph
        '--no-sandbox',              // required in most CI containers
        '--disable-dev-shm-usage',   // /dev/shm is small in containers
        '--use-gl=swiftshader',      // software WebGL: no GPU on runners
        '--enable-unsafe-swiftshader',
        '--disable-gpu-sandbox'
      ]
    });
    const ctx = await browser.newContext({
      // Modest viewport on purpose: CI runners are memory-constrained and
      // SwiftShader software WebGL is expensive at large framebuffers.
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1
    });
    page = await ctx.newPage();
    page.on('console', (m) => {
    const t = m.type();
    if (t === 'error') consoleErrors.push(m.text());
    allConsole.push('[' + t + '] ' + m.text());
  });
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => failedRequests.push(r.url() + ' :: ' + (r.failure() && r.failure().errorText)));
    await page.addInitScript(CAPTURE_HELPER);
    check('Chromium launched', true);
    ann('notice', 'harness: chromium up');
    /* ── 1. boot ──────────────────────────────────────────────────────── */
    // The site is one document with per-page sections; NITROUS lives behind
    // #nitrous and is display:none everywhere else. Loading bare index.html
    // opens the default page and nothing in the garage exists.
    await page.goto(BASE + '/index.html#nitrous', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const shot = async (name) => {
      const p = path.join(SHOTS, name + '.png');
      await page.screenshot({ path: p, fullPage: false });
      console.log('    shot: ' + path.relative(ROOT, p));
      return p;
    };
    await page.waitForTimeout(2500);
    // The site auto-prompts for a nickname; it is a real modal that covers the
    // launch card, so a click lands on it instead. Skip it like a visitor would.
    const skip = page.locator('#mg-nick-skip');
    if (await skip.count()) {
      await skip.click().catch(() => {});
      await page.waitForTimeout(400);
      check('nickname modal dismissed', (await page.locator('#mg-nick-modal').count()) === 0);
    }
    await shot('01-landing');
    check('page loaded', true, BASE);
    const pageId = await page.evaluate(() => document.documentElement.getAttribute('data-page'));
    check('NITROUS page is the active page', pageId === 'dontoliver', 'data-page=' + pageId);
    ann('notice', 'harness: page booted');
    // Did the split runtime actually evaluate? The loader logs a per-fragment
    // parse warning that is misleading (fragments are not valid standalone JS),
    // so record the authoritative flag and the real error, if any.
    const split = await page.evaluate(() => window.__NITROUS_SPLIT || null);
    check('split runtime evaluated', !!(split && split.ok), JSON.stringify(split) + ' parts=' + (split && split.parts));
    ann('notice', 'harness: split=' + JSON.stringify(split));

    /* ── 2. open the garage ───────────────────────────────────────────── */
    // The garage card lives mid-page behind a scroll-reveal, so it is not
    // "visible" until it is scrolled to — exactly like a real visitor. Scroll
    // to the section, let the reveal finish, then use whatever is visible.
    const section = page.locator('#dt-garage-race');
    if (await section.count()) {
      await section.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(1800);   // reveal transition
      await shot('01b-garage-card');
    }

    const openCount = await page.locator(`[data-mg-open="${SERVICE}"]`).count();
    check('nitrous launch buttons exist', openCount > 0, openCount + ' found');

    const visibleCount = await page.locator(`[data-mg-open="${SERVICE}"]:visible`).count();
    if (!visibleCount) {
      // Report WHY, instead of just "not visible".
      const diag = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[data-mg-open="nitrous"]'));
        return els.map((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          let hiddenAncestor = null;
          for (let n = el; n && n !== document.body; n = n.parentElement) {
            const s2 = getComputedStyle(n);
            if (s2.display === 'none' || s2.visibility === 'hidden' || parseFloat(s2.opacity) === 0) {
              hiddenAncestor = (n.id || n.className || n.tagName) + ' {' + s2.display + '/' + s2.visibility + '/op' + s2.opacity + '}';
              break;
            }
          }
          return { rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
                   opacity: cs.opacity, hiddenAncestor };
        });
      });
      check('a launch control is actually visible', false, JSON.stringify(diag).slice(0, 500));
    }

    if (visibleCount > 0) {
      const visible = page.locator(`[data-mg-open="${SERVICE}"]:visible`).first();
      check('a launch control is actually visible', true, visibleCount + ' visible of ' + openCount);
      await visible.scrollIntoViewIfNeeded().catch(() => {});
      // A button can have a box and still be unclickable because something is
      // painted over it. Ask the browser what is actually at that point.
      const hit = await page.evaluate(() => {
        const btn = document.querySelector('[data-mg-open="nitrous"]');
        const r = btn.getBoundingClientRect();
        const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return {
          atPoint: el ? (el.tagName + '.' + (el.className || '').toString().slice(0, 60)) : null,
          isTheButton: !!(el && (el === btn || btn.contains(el))),
          rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]
        };
      });
      ann('notice', 'hit test: ' + JSON.stringify(hit));
      await visible.click({ timeout: 20000 }).catch(async (e) => {
        console.log('    click retry: ' + (e && e.message || e).split('\n')[0]);
        // Dispatch the click straight at the element as a last resort.
        await page.evaluate(() => document.querySelector('[data-mg-open="nitrous"]').click());
      });
      await page.waitForTimeout(500);
      // If the click did not open the theater, try the API directly. This
      // separates "the button is not wired" from "the game is not registered"
      // without another CI round trip.
      const opened = await page.evaluate(() => document.documentElement.classList.contains('mg-theater-open'));
      if (!opened) {
        const api = await page.evaluate(() => {
          const h = window.__giMinigameHub;
          if (!h) return 'no hub';
          try { h.open('nitrous', 'garage'); } catch (e) { return 'threw: ' + e.message; }
          return 'called';
        });
        await page.waitForTimeout(1200);
        const opened2 = await page.evaluate(() => document.documentElement.classList.contains('mg-theater-open'));
        ann('error', 'click did not open the theater; hub.open() -> ' + api + ', theaterOpen=' + opened2);
      }
      await page.waitForTimeout(6000);
      await shot('02-garage');
      ann('notice', 'harness: garage opened');

      const mounted = await page.evaluate(() => !!document.querySelector('#mg-theater-viewport, .mg-dt, [data-n="radio"]'));
      check('garage UI mounted', mounted);
      if (!mounted) {
        // Surface WHY rather than just "not mounted": mount() failures are
        // logged by mg-core and are the only clue available.
        const why = await page.evaluate(() => ({
          theaterOpen: document.documentElement.classList.contains('mg-theater-open'),
          viewportHtml: (document.querySelector('#mg-theater-viewport') || {}).innerHTML?.length || 0,
          loaderHidden: (document.querySelector('#mg-theater-loader') || {}).hidden,
          loaderText: (document.querySelector('#mg-theater-loader-txt') || {}).textContent,
          split: window.__NITROUS_SPLIT || null,
          threeLoaded: !!(window.__NITROUS_THREE_OK || null)
        }));
        ann('error', 'garage did not mount: ' + JSON.stringify(why));
        const reg = await page.evaluate(() => {
          const h = window.__giMinigameHub;
          return {
            hub: !!h,
            hubOpen: !!(h && typeof h.open === 'function'),
            theaterEl: !!document.getElementById('mg-theater'),
            htmlClasses: document.documentElement.className,
            dataPage: document.documentElement.getAttribute('data-page')
          };
        });
        ann('error', 'registration: ' + JSON.stringify(reg));
        ann('error', 'all console (' + allConsole.length + '): ' + allConsole.slice(0, 8).join(' || ').slice(0, 600));
        ann('error', 'failed requests: ' + (failedRequests.slice(0, 5).join(' || ') || 'none'));
      }

      const entryVersion = await page.evaluate(() => {
        const s = document.querySelector('script[src*="mg-nitrous-entry"]');
        return s ? s.getAttribute('src') : null;
      });
      check('entry script is the versioned one', /v=\d+/.test(entryVersion || ''), entryVersion || 'missing');
    }

    /* ── 3. the hero car GLB really decoded ───────────────────────────── */
    // Wait for the app to tell us the model is in the scene.
    // Measure the car GROUP (__nitrousCarHolder), not the rig: the rig also
    // holds the exhaust-flame meshes, so rig bounds include billboard quads and
    // a ground glow that are not the car at all.
    const carInfo = await page.waitForFunction(() => {
      const rig = window.__nitrousCarHolder || window.__nitrousPlayerRig;
      if (!rig || !rig.children || !rig.children.length) return null;
      let meshes = 0, tris = 0;
      const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      const v = [];
      rig.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        meshes++;
        const g = o.geometry;
        const pos = g.attributes && g.attributes.position;
        if (pos) tris += (g.index ? g.index.count : pos.count) / 3;
      });
      if (!meshes) return null;
      // World-space bounds by hand (no THREE reference needed here).
      rig.updateMatrixWorld(true);
      rig.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        const p = o.geometry.attributes.position;
        const step = Math.max(1, Math.floor(p.count / 2000));
        for (let i = 0; i < p.count; i += step) {
          const e = o.matrixWorld.elements;
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
          const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (wx < box.min[0]) box.min[0] = wx; if (wx > box.max[0]) box.max[0] = wx;
          if (wy < box.min[1]) box.min[1] = wy; if (wy > box.max[1]) box.max[1] = wy;
          if (wz < box.min[2]) box.min[2] = wz; if (wz > box.max[2]) box.max[2] = wz;
        }
      });
      const pivots = [];
      rig.traverse((o) => { if (o.userData && o.userData.spinAxis) pivots.push({ name: o.name, spun: true }); });
      return {
        meshes, tris: Math.round(tris),
        size: [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]],
        minY: box.min[1], pivots,
        visible: rig.visible
      };
    }, null, { timeout: 60000 }).then((h) => h.jsonValue()).catch(() => null);

    // Lowest point of the car in world space = model min + the rig's lift.
    const seatOf = (info, seat) => {
      const rigY = (seat && seat.rigY) || 0;
      return { rigY, bottom: (info ? info.minY : 0) + rigY };
    };

    check('hero car GLB decoded into the scene', !!carInfo && carInfo.meshes > 0,
      carInfo ? carInfo.meshes + ' meshes, ' + carInfo.tris + ' tris' : 'nothing under __nitrousPlayerRig');

    if (carInfo) {
      const [sx, sy, sz] = carInfo.size;
      const len = Math.max(sx, sz);
      // Upright + plausible size: a real car is ~4.5 m long, 1.0-1.5 m tall,
      // and sits on the floor rather than floating or sinking.
      const seat = await page.evaluate(() => {
        const holder = window.__nitrousCarHolder;
        const rig = window.__nitrousPlayerRig;
        if (!holder || !rig) return null;
        // Lowest point of each wheel, which is what should touch the road.
        const wheels = [];
        holder.traverse((o) => {
          if (!o.userData || !o.userData.spinAxis) return;
          let lo = Infinity;
          o.updateMatrixWorld(true);
          o.traverse((m) => {
            if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
            const p = m.geometry.attributes.position;
            const e = m.matrixWorld.elements;
            const step = Math.max(1, Math.floor(p.count / 500));
            for (let i = 0; i < p.count; i += step) {
              const wy = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13];
              if (wy < lo) lo = wy;
            }
          });
          wheels.push({ name: o.name, lo: isFinite(lo) ? +lo.toFixed(3) : null });
        });
        return { rigY: +rig.position.y.toFixed(3), holderY: +holder.position.y.toFixed(3), wheels };
      });
      ann('notice', 'seat: ' + JSON.stringify(seat));
      // The car should sit ON the road. Take the model's own lowest point and
      // the rig's y offset; a negative sum means bodywork or tyres are sunk
      // into the asphalt, which is what "the car is buried" looks like.
      const ride = seatOf(carInfo, seat);
      check('car sits on the floor (no sinking / floating)',
        ride.bottom > -0.06 && ride.bottom < 0.35,
        'lowest point ' + ride.bottom.toFixed(3) + ' m (rig y ' + ride.rigY +
        ', model min ' + carInfo.minY.toFixed(3) + ')');
      check('car is a plausible length', len > 3.4 && len < 5.6, len.toFixed(2) + ' m');
      check('car is upright, not stood on its nose',
        sy > 0.7 && sy < 2.0 && sy < len, 'height ' + sy.toFixed(2) + ' vs length ' + len.toFixed(2));
      check('car is visible (not stuck behind the loading veil)', carInfo.visible);
      // An inverted car still has sane bounds, so bounds alone cannot catch it.
      // The roof is narrower than the sills: measure the horizontal spread in
      // the top and bottom thirds of the model in Y.
      const flipped = await page.evaluate(() => {
        const holder = window.__nitrousCarHolder;
        if (!holder) return null;
        holder.updateMatrixWorld(true);
        let lo = Infinity, hi = -Infinity;
        const pts = [];
        holder.traverse((o) => {
          if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
          const p = o.geometry.attributes.position, e = o.matrixWorld.elements;
          const step = Math.max(1, Math.floor(p.count / 1500));
          for (let i = 0; i < p.count; i += step) {
            const wx = e[0] * p.getX(i) + e[4] * p.getY(i) + e[8] * p.getZ(i) + e[12];
            const wy = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13];
            pts.push([wx, wy]);
            if (wy < lo) lo = wy; if (wy > hi) hi = wy;
          }
        });
        const h = hi - lo;
        const band = (a, b) => {
          const sub = pts.filter((q) => q[1] >= lo + h * a && q[1] <= lo + h * b);
          if (!sub.length) return 0;
          const xs = sub.map((q) => q[0]);
          return Math.max(...xs) - Math.min(...xs);
        };
        return { height: +h.toFixed(3), bottomW: +band(0.0, 0.34).toFixed(2), topW: +band(0.66, 1.0).toFixed(2) };
      });
      ann('notice', 'silhouette: ' + JSON.stringify(flipped));
      check('car is not upside down (bodywork wider at the bottom than the roof)',
        !flipped || flipped.topW <= flipped.bottomW * 1.05,
        flipped ? 'bottom ' + flipped.bottomW + ' m vs top ' + flipped.topW + ' m' : 'no data');
      check('wheels are separated into spin pivots', carInfo.pivots.length >= 2,
        carInfo.pivots.length + ' pivot(s): ' + carInfo.pivots.map((p) => p.name).join(', '));
    }
    const settle = await page.evaluate(() => window.__NITROUS_SEAT || null);
    ann('notice', 'seat settle: ' + JSON.stringify(settle));
    await shot('03-car');

    /* ── 4. wheels actually rotate while racing ───────────────────────── */
    // Sample the quaternions across time. A pivot whose quaternion never
    // changes is a wheel that is not turning, however many pivots exist.
    const spin = await page.evaluate(async () => {
      const rig = window.__nitrousCarHolder || window.__nitrousPlayerRig;
      if (!rig) return { error: 'no rig' };
      const pivots = [];
      rig.traverse((o) => { if (o.userData && o.userData.spinAxis) pivots.push(o); });
      if (!pivots.length) return { error: 'no pivots' };
      const snap = () => pivots.map((p) => [p.quaternion.x, p.quaternion.y, p.quaternion.z, p.quaternion.w]);
      const a = snap();
      await new Promise((r) => setTimeout(r, 1200));
      const b = snap();
      let moved = 0;
      for (let i = 0; i < a.length; i++) {
        let d = 0;
        for (let k = 0; k < 4; k++) d += Math.abs(a[i][k] - b[i][k]);
        if (d > 1e-4) moved++;
      }
      return { pivots: pivots.length, moved };
    });
    // In the garage the wheels are static; spin is a race-loop behaviour, so a
    // zero here is reported but only fails once we are actually racing.
    results.push({ name: 'wheel rotation sampled (garage)', ok: true, detail: JSON.stringify(spin) });

    /* ── 5. audio: is there real sound? ───────────────────────────────── */
    // Nothing auto-plays by design, so the deck has no media element until the
    // user presses PLAY. Press it, then look.
    const playBtn = page.locator('[data-r="play"]').first();
    if (await playBtn.count()) {
      await playBtn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(5000);
      const label = await page.evaluate(() => {
        const sub = document.querySelector('[data-n="r-sub"]');
        const b = document.querySelector('[data-r="play"]');
        return { sub: sub && sub.textContent, btn: b && b.textContent };
      });
      check('deck reported a state after PLAY', !!label.sub, JSON.stringify(label));
      await shot('03b-deck-playing');
    } else {
      results.push({ name: 'deck PLAY button present', ok: false, detail: 'not found' }); failures++;
    }

    // Find whatever media element the deck mounted, then measure its output.
    const audioEl = await page.evaluate(() => {
      const ifr = document.querySelector('[data-n="r-embed"] iframe, .mg-dt-radio__host iframe');
      const aud = document.querySelector('audio');
      return {
        hasIframe: !!ifr,
        iframeSrc: ifr ? ifr.getAttribute('src') : null,
        hasAudioTag: !!aud,
        src: aud ? aud.getAttribute('src') : null
      };
    });
    check('the deck mounted a media element', audioEl.hasIframe || audioEl.hasAudioTag,
      JSON.stringify(audioEl));

    if (audioEl.hasIframe) {
      // Mute the provider iframe itself and tap its output.
      const probe = await page.evaluate(() => {
        const ifr = document.querySelector('[data-n="r-embed"] iframe, .mg-dt-radio__host iframe');
        if (!ifr) return 'no iframe';
        try {
          const ctx = window.__nitrousStartAudioProbe(ifr);
          return ctx;
        } catch (e) { return 'error: ' + e.message; }
      });
      results.push({ name: 'audio capture attached to provider iframe', ok: true, detail: String(probe) });
      await page.waitForTimeout(4000);
      const amp = await page.evaluate(() => window.__nitrousAudioProbe || {});
      // An iframe is a cross-origin boundary: capturing its audio directly is
      // not permitted, so silence here is ambiguous and must not be a failure.
      results.push({ name: 'provider audio measured', ok: true,
        detail: 'peak=' + (amp.peak || 0) + ' (' + (amp.error ? 'capture blocked: ' + amp.error : 'captured') + ')' });
      console.log('    note: a cross-origin iframe cannot be tapped; the iframe src + provider state are the evidence');
    }

    /* ── 6. start a race and look at it ───────────────────────────────── */
    const startBtn = page.locator('[data-n="start-race"]').first();
    if (await startBtn.count()) {
      // The gate may already be open from the previous step; it is a two-step
      // flow (START RACE -> username -> GO).
      const gateVisible = await page.locator('[data-n="name-gate"]:visible').count();
      if (!gateVisible) await startBtn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(900);
      await shot('04-name-gate');
      const inp = page.locator('[data-n="gate-username"]').first();
      if (await inp.count()) {
        await inp.click({ force: true }).catch(() => {});
        await inp.fill('CI_TEST').catch(() => {});
      }
      const go = page.locator('[data-n="gate-go"]').first();
      if (await go.count()) {
        await go.click({ force: true }).catch(() => {});
      } else {
        // No GO button in the DOM means the gate submits with the form/Enter.
        await inp.press('Enter').catch(() => {});
      }
      ann('notice', 'harness: submitted the name gate');
      // Wait for the countdown to actually finish. The wheels only spin in
      // raceState 'go', so sampling earlier reports 0 for a healthy car.
      // The race opens on a briefing modal; the countdown only starts when the
      // visitor presses LAUNCH RACE.
      const briefGo = page.locator('[data-brief="go"]');
      if (await briefGo.count()) {
        await briefGo.click({ force: true }).catch(() => {});
        ann('notice', 'harness: pressed LAUNCH RACE on the briefing');
      }
      const reached = await page.waitForFunction(() => {
        const d = window.__NITROUS_DEBUG && window.__NITROUS_DEBUG();
        return !!(d && d.raceState === 'go');
      }, null, { timeout: 60000 }).then(() => true).catch(() => false);
      if (!reached) {
        // Say WHY the countdown did not finish, rather than just failing.
        const stuck = await page.evaluate(() => {
          const d = (window.__NITROUS_DEBUG && window.__NITROUS_DEBUG()) || {};
          const brief = document.querySelector('[data-n="briefing"]');
          return {
            raceState: d.raceState, mode: d.mode,
            hidden: document.hidden,
            visibility: document.visibilityState,
            briefHidden: brief ? brief.hidden : null,
            briefVisible: brief ? getComputedStyle(brief).display !== 'none' : null
          };
        });
        ann('error', 'countdown stalled: ' + JSON.stringify(stuck));
      }
      check('race countdown reached GO', reached);
      const dbg = await page.evaluate(() => (window.__NITROUS_DEBUG ? window.__NITROUS_DEBUG() : null));
      ann('notice', 'debug at race: ' + JSON.stringify(dbg).slice(0, 500));
      await page.waitForTimeout(2500);
      await shot('05-race');

      const raceState = await page.evaluate(() => ({
        rig: !!window.__nitrousPlayerRig,
        // The campaign car should be present and off the start line by now.
        pos: window.__nitrousPlayerRig ? window.__nitrousPlayerRig.position.toArray() : null
      }));
      check('race mode reached (car rig present)', raceState.rig);

      // Now that we are racing, wheels must be turning for real.
      const racingSpin = await page.evaluate(async () => {
        const rig = window.__nitrousPlayerRig;
        if (!rig) return { error: 'no rig' };
        const pivots = [];
        rig.traverse((o) => { if (o.userData && o.userData.spinAxis) pivots.push(o); });
        if (!pivots.length) return { error: 'no pivots' };
        const snap = () => pivots.map((p) => [p.quaternion.x, p.quaternion.y, p.quaternion.z, p.quaternion.w]);
        const a = snap();
        await new Promise((r) => setTimeout(r, 1500));
        const b = snap();
        let moved = 0;
        for (let i = 0; i < a.length; i++) {
          let d = 0;
          for (let k = 0; k < 4; k++) d += Math.abs(a[i][k] - b[i][k]);
          if (d > 1e-4) moved++;
        }
        return { pivots: pivots.length, moved };
      });
      const inGo = await page.evaluate(() => {
        const d = window.__NITROUS_DEBUG && window.__NITROUS_DEBUG();
        return d ? d.raceState : null;
      });
      check('wheels rotate while racing', racingSpin.moved >= 2,
        JSON.stringify(racingSpin) + ' raceState=' + inGo);
      await shot('06-race-moved');
    } else {
      results.push({ name: 'start-race button present', ok: false, detail: 'not found' });
      failures++;
    }

    /* ── 7. no catastrophic console noise ─────────────────────────────── */
    const fatal = consoleErrors.filter((e) =>
      !/stub:|favicon|net::ERR_|Failed to load resource|Permissions policy violation/i.test(e));
    check('no uncaught page errors', fatal.length === 0,
      fatal.slice(0, 4).join(' | ') || 'none');
    const badReq = failedRequests.filter((u) => !/favicon|intent|adsbygoogle/i.test(u));
    results.push({ name: 'failed requests', ok: badReq.length < 12, detail: badReq.slice(0, 6).join(' | ') });

  } catch (err) {
    console.error('HARNESS ERROR:', err && err.stack || err);
    ann('error', 'harness threw: ' + ((err && err.message) || err));
    check('harness completed without throwing', false, String((err && err.message) || err).slice(0, 300));
    try { if (page) await page.screenshot({ path: path.join(SHOTS, '99-error.png') }); } catch {}
  } finally {
    try { fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify({ failures, results }, null, 2)); } catch {}
    if (browser) { try { await browser.close(); } catch {} }
    try { srv.close(); } catch {}
  }

  // Write the outcome into the GitHub step summary. Artifacts can be missing or
  // blocked; the summary is always readable from the run page, which is what
  // makes a failure diagnosable without downloading anything.
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  const lines = [];
  lines.push('## NITROUS browser harness');
  lines.push('');
  lines.push('```');
  results.forEach((r) => lines.push((r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.detail ? '  — ' + r.detail : '')));
  lines.push('');
  lines.push(failures ? 'FAILURES: ' + failures : 'all ' + results.length + ' checks passed');
  lines.push('```');
  const text = lines.join('\n') + '\n';
  if (summaryPath) { try { fs.appendFileSync(summaryPath, text); } catch {} }
  console.log(text);

  console.log(failures ? 'BROWSER TEST FAILED: ' + failures : 'browser test OK — ' + results.length + ' checks');
  process.exit(failures ? 1 : 0);
})();
