/* js/nitrous/p23.js — new-asset furniture: studio kit, 919, city props
   SPLIT PART 23 of 23 — appended AFTER p22 on purpose.

   p22 is the part that closes the IIFE (`})();`). This block therefore sits
   outside the closure and only talks to the running scene through the
   `window.__nitrous*` handles that the earlier parts publish. That keeps the
   addition contained: nothing here can break the interior of the closure, and
   if a model is missing it simply does not appear.

   Everything is driven off two exported tables so artists can move furniture
   without touching code:
     window.__NITROUS_GARAGE_PLAN  (p10)  [id, x, z, height, yaw]
     window.__NITROUS_NEW_ASSETS          (below) id -> {url, fit, yaw, shadow}
*/
(function () {
  'use strict';

  /* ── REGISTRY ─────────────────────────────────────────────────────────
   * Models the user uploaded. `fit` is the target height in metres (props are
   * normalised to it, so a model exported at any scale drops in correctly);
   * `yaw` is a fixed correction for models authored facing the wrong way.
   *
   * The uploaded files are enormous (a 6.7 MB sign, a 10 MB service station, an
   * 18 MB city kit) but each is only a handful of meshes. They are loaded
   * lazily, one at a time, only when the bay is first shown. */

  const M = 'assets/models/';
  const A = 'assets/';

  const REGISTRY = {
    // ── hero car ────────────────────────────────────────────────────────
    p919:    { url: M + 'porsche_919_hybrid_evo.glb', fit: 1.05, yaw: 0, car: true },

    // ── garage studio kit ───────────────────────────────────────────────
    // The garage is a working studio, so the set is a DJ booth + desk setup,
    // not another row of chairs.
    laptop:  { url: M + 'props/laptop.glb',   fit: 0.26 },
    monitor: { url: M + 'props/monitor.glb',  fit: 0.42 },
    deck:    { url: M + 'props/djdeck.glb',   fit: 0.12 },
    casque:  { url: M + 'props/headphones.glb', fit: 0.22 },
    jacket:  { url: M + 'props/jacket.glb',   fit: 0.90 },
    drawer:  { url: M + 'props/drawers.glb',  fit: 0.72 },
    desk:    { url: M + 'props/desk.glb',     fit: 0.76 },
    crate:   { url: M + 'props/crate.glb',    fit: 0.44 },

    // ── route furniture (uploaded) ──────────────────────────────────────
    gantry:  { url: M + 'sign-gantry-wide.glb', fit: 7.5, yaw: Math.PI },
    gantryL: { url: M + 'sign-gantry-left.glb',        fit: 7.5, yaw: Math.PI },
    gantryR: { url: M + 'sign-gantry-right.glb',       fit: 7.5, yaw: Math.PI },
    station: { url: M + 'gasstation.glb', fit: 9.0 },
    factory: { url: M + 'factory-towers.glb', fit: 22.0 },
    towers:  { url: M + 'skyscrapers.glb',  fit: 60.0 },
    shed:    { url: M + 'warehouse.glb', fit: 6.0 },
    citykit: { url: M + 'city-buildings.glb', fit: 45.0 },
    pine:    { url: M + 'pine-4m.glb', fit: 4.0 }
  };

  const state = {
    THREE: null,
    kit: null,
    cache: Object.create(null),
    pending: Object.create(null),
    garageLoaded: false,
    routeLoaded: false
  };

  function ok() {
    return !!(state.THREE && state.kit && state.kit.GLTFLoader);
  }

  /* Draco-aware. p23 loads the uploaded city/route assets (gas station,
   * skyscrapers, sign gantries) and several of them are Draco-compressed, so a
   * bare GLTFLoader throws "No DRACOLoader instance provided" and the model
   * never appears — that was the round-7 "the new things don't load at all".
   *
   * makeGltfLoader lives in p01, and p01 publishes it on the window because
   * p23 runs outside that IIFE. There is deliberately NO bare-loader fallback:
   * silently loading without Draco is exactly the bug. If the factory is
   * missing we still attach a decoder by hand.
   */
  function loader() {
    const kit = state.kit;
    if (typeof window.__NITROUS_MAKE_LOADER === 'function') {
      return window.__NITROUS_MAKE_LOADER(kit);
    }
    const l = new kit.GLTFLoader();
    if (kit.DRACOLoader) {
      const draco = new kit.DRACOLoader();
      draco.setDecoderPath(new URL('assets/models/draco/', document.baseURI || location.href).href);
      l.setDRACOLoader(draco);
    } else {
      console.warn('[nitrous] no DRACOLoader available; compressed assets will fail');
    }
    return l;
  }

  /* Procedural fallback published by p24. Returns null when the item has no
   * hand-built equivalent, which is the signal to simply skip it. */
  function procStudio(id) {
    const P = window.__NITROUS_STUDIO_PROC;
    return P && P.has && P.has(id) ? P.build(id) : null;
  }

  /* Load-or-reuse. Always hands back a fresh clone so two placements of the
   * same sign do not share a transform.
   * `quiet` suppresses the "unavailable" log for known-optional props. */
  function get(id, cb, quiet) {
    const e = REGISTRY[id];
    if (!e || !ok()) { cb(null); return; }
    if (state.cache[id]) { cb(state.cache[id].clone(true)); return; }
    if (state.pending[id]) { state.pending[id].push(cb); return; }
    state.pending[id] = [cb];

    const finish = (root) => {
      const q = state.pending[id] || [];
      delete state.pending[id];
      q.forEach((fn) => fn(root ? root.clone(true) : null));
    };

    loader().load(
      e.url,
      (gltf) => {
        const THREE = state.THREE;
        const root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!root) { finish(null); return; }
        // Normalise: scale to `fit` height, sit on y = 0, centre on X/Z.
        root.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        if (e.fit && size.y > 0.0001) {
          root.scale.multiplyScalar(e.fit / size.y);
          root.updateMatrixWorld(true);
          box = new THREE.Box3().setFromObject(root);
        }
        root.position.x -= (box.min.x + box.max.x) / 2;
        root.position.z -= (box.min.z + box.max.z) / 2;
        root.position.y -= box.min.y;
        if (e.yaw) root.rotation.y += e.yaw;

        root.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.frustumCulled !== undefined) o.frustumCulled = true;
          // The uploads ship with atlas/vertex materials; make sure they at
          // least respond to the scene lighting correctly.
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map && THREE.SRGBColorSpace && m.map.colorSpace !== undefined) {
              m.map.colorSpace = THREE.SRGBColorSpace;
            }
            if (m.map && m.map.anisotropy !== undefined) {
              m.map.anisotropy = window.__NITROUS_MAX_ANISO || 8;
            }
            m.needsUpdate = true;
          });
        });

        state.cache[id] = root;
        finish(root);
      },
      undefined,
      (err) => {
        if (!quiet) console.info('[nitrous] asset "' + id + '" unavailable:', e.url, err && err.message);
        finish(null);
      }
    );
  }

  /* ── GARAGE STUDIO KIT ────────────────────────────────────────────────
   * Appended to p10's plan so the existing loader places them. Coordinates are
   * metres in the bay; the turntable disc is r 3.65 at the origin. */
  /* Heights are the objects' *real* size in metres, not a normalisation
   * factor: the procedural builders in p24/p25 are already modelled to scale,
   * and a matching GLB should be authored at scale too. `base` lifts a piece
   * that sits on something else (deck on the booth plinth, laptop on the
   * desk, jacket on its wall hook). */
  const STUDIO_PLAN = [
    // ── DJ booth, right of the turntable, angled in toward the car ──────
    ['djtable',  6.05, -3.55, 0.74,  0.92],            // desk doubles as the plinth
    ['djdeck',   6.05, -3.55, 0.11,  0.92, 0.74],
    ['monitor',  6.05, -4.38, 0.42,  0.92, 0.74],
    ['casque',   5.36, -3.18, 0.23,  1.70, 0.74],      // slung over the plinth edge
    // ── engineering desk, left of the turntable ─────────────────────────
    ['desk',    -6.15, -3.10, 0.74, -1.24],
    ['laptop',  -6.05, -3.05, 0.21, -1.24, 0.74],
    // ── kit storage, behind the booth ──────────────────────────────────
    ['drawer',   8.15,  0.55, 1.00, -1.45],
    ['crate',    8.15, -0.55, 0.60,  0.30],
    // ── the jacket, hung above the workbench on the left wall ──────────
    ['jacket', -15.34,  2.80, 0.74,  Math.PI / 2, 1.86]
  ];

  /* ── ROUTE FURNITURE ──────────────────────────────────────────────────
   * Only the pieces that read at speed: sign gantries over the road, a
   * service station and a factory off the shoulder, and one skyline set per
   * city instead of a repeated box. */
  const ROUTE_PLAN = [
    // gantries: one per stage borough, spanning the carriageway
    { id: 'gantry', stage: 0, at: 620 },
    { id: 'gantry', stage: 1, at: 520 },
    { id: 'gantry', stage: 2, at: 640 },
    { id: 'gantry', stage: 3, at: 560 },
    // off-shoulder set dressing
    { id: 'station', stage: 0, at: 380, lat: -26, yaw: 0.35 },
    { id: 'factory', stage: 0, at: 980, lat: 34, yaw: -0.6 },
    { id: 'factory', stage: 1, at: 700, lat: -38, yaw: 0.9 },
    { id: 'shed',    stage: 1, at: 300, lat: 22, yaw: -0.4 },
    { id: 'towers',  stage: 2, at: 880, lat: -52, yaw: 0.2 },
    { id: 'towers',  stage: 2, at: 160, lat: 46, yaw: -0.3 },
    { id: 'station', stage: 3, at: 760, lat: 24, yaw: -0.5 },
    { id: 'citykit', stage: 3, at: 1100, lat: -70, yaw: 0.15 }
  ];

  /* ── MOUNT ────────────────────────────────────────────────────────────── */
  function whenReady(cb, tries) {
    if (ok()) { cb(); return; }
    if ((tries || 0) > 160) return;      // ~8 s then give up quietly
    setTimeout(() => whenReady(cb, (tries || 0) + 1), 50);
  }

  function planEntries() {
    const plan = window.__NITROUS_GARAGE_PLAN;
    const map = {
      desk: 'desk', laptop: 'laptop', monitor: 'monitor', djdeck: 'deck',
      casque: 'casque', drawer: 'drawer', crate: 'crate', jacket: 'jacket'
    };
    const extra = [];
    STUDIO_PLAN.forEach((row) => {
      const [alias, x, z, h, yaw, base] = row;
      // 'djtable' is the desk reused as the booth plinth.
      const real = alias === 'djtable' ? 'desk' : map[alias];
      if (!real) return;
      extra.push(['studio_' + alias, real, x, z, h, yaw, base || 0]);
    });
    return { map, extra, plan };
  }

  function placeInto(group, obj, x, z, h, yaw, base) {
    const THREE = state.THREE;
    if (!obj) return null;
    // Re-normalise to the requested height so a shared model can appear at two
    // different sizes (desk as desk vs desk as booth).
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    if (h && size.y > 0.0001) obj.scale.multiplyScalar(h / size.y);
    obj.updateMatrixWorld(true);
    // b2 kept for the height measurement above; positions come from b3.
    // Bounds are axis-aligned *before* the yaw is applied, so applying the
    // yaw last would swing a desk several centimetres out of place. Rotate
    // first, then re-measure, then centre.
    obj.rotation.y = yaw || 0;
    obj.updateMatrixWorld(true);
    const b3 = new THREE.Box3().setFromObject(obj);
    obj.position.x += x - (b3.min.x + b3.max.x) / 2;
    obj.position.z += z - (b3.min.z + b3.max.z) / 2;
    obj.position.y += -b3.min.y + (base || 0);
    group.add(obj);
    return obj;
  }

  /* Returns true only when the kit was actually parented. The garage group is
   * created by p11 during mount(), which happens after three.js resolves, so a
   * single attempt at DOMContentLoaded can easily arrive too early: the boot
   * loop has to be allowed to retry rather than mark itself done. */
  function mountGarage() {
    if (state.garageLoaded) return true;
    const g = window.__nitrousGarage;
    if (!g || !ok()) return false;
    state.garageLoaded = true;

    const host = new state.THREE.Group();
    host.name = 'nitrous-studio-kit';
    g.add(host);

    const { extra } = planEntries();
    // One model may be referenced by several rows (desk twice), so group the
    // placements by underlying asset to reuse each loaded clone.
    const byAsset = new Map();
    extra.forEach((row) => {
      const [key, asset, x, z, h, yaw, base] = row;
      if (!byAsset.has(asset)) byAsset.set(asset, []);
      byAsset.get(asset).push([key, x, z, h, yaw, base]);
    });

    byAsset.forEach((rows, asset) => {
      // Reuse the shared load-or-clone cache, but when the GLB is not in the
      // repo fall back to the procedural builder from p24, which models the
      // same object out of real geometry. Uploading a GLB later wins silently.
      get(asset, (obj) => {
        const root = obj || procStudio(asset);
        if (!root) return;
        rows.forEach(([key, x, z, h, yaw, base]) => {
          placeInto(host, root.clone(true), x, z, h, yaw, base);
        });
        // Jacket gets hung on the wall rather than standing on the floor.
        if (asset === 'jacket') window.__nitrousStudioJacket = host;
      }, true);
    });

    // Keep them out of the way when the race starts.
    window.__nitrousStudioHost = host;
    return true;
  }

  function mountRoute() {
    if (state.routeLoaded) return true;
    const race = window.__nitrousRace;
    if (!race || !ok()) return false;
    const THREE = state.THREE;
    state.routeLoaded = true;

    const host = new THREE.Group();
    host.name = 'nitrous-route-furniture';
    race.add(host);

    const stageLen = (window.__NITROUS_STAGE_LEN || 1800);

    ROUTE_PLAN.forEach((row) => {
      const z = -(row.stage * stageLen + row.at);   // world runs toward -Z
      get(row.id, (obj) => {
        if (!obj) return;
        const lat = row.lat || 0;
        obj.position.x = lat;
        obj.position.z = z;
        obj.rotation.y = row.yaw || 0;
        host.add(obj);
      });
    });

    window.__nitrousRouteHost = host;
    return true;
  }

  function boot() {
    /* three.js is loaded as an ES module and handed to mount() as ctx.threeKit;
     * the bundle re-publishes it on the window for exactly this kind of late
     * addition. Poll until *both* the kit and the scene groups exist, then stop.
     * A garage group that appears on tick 3 but not tick 1 used to mean the
     * studio kit never mounted at all. */
    const grab = (n) => {
      const kit = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
      if (kit && kit.THREE && kit.GLTFLoader) {
        state.THREE = kit.THREE;
        state.kit = kit;
        mountGarage();
        mountRoute();
      }
      // ~12 s at 50 ms, then give up quietly; assets that are missing stay missing.
      if (n > 240) return;
      if (state.garageLoaded && state.routeLoaded) return;
      setTimeout(() => grab(n + 1), 50);
    };
    grab(0);
  }

  window.__NITROUS_NEW_ASSETS = REGISTRY;
  window.__NITROUS_MOUNT_STUDIO = mountGarage;
  window.__NITROUS_MOUNT_ROUTE = mountRoute;
  if (window.__NITROUS_STAGE_LEN === undefined) window.__NITROUS_STAGE_LEN = 1800;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
