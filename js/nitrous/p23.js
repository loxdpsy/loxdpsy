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

  function loader() {
    return new state.kit.GLTFLoader();
  }

  /* Load-or-reuse. Always hands back a fresh clone so two placements of the
   * same sign do not share a transform. */
  function get(id, cb) {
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
        console.info('[nitrous] asset "' + id + '" unavailable:', e.url, err && err.message);
        finish(null);
      }
    );
  }

  /* ── GARAGE STUDIO KIT ────────────────────────────────────────────────
   * Appended to p10's plan so the existing loader places them. Coordinates are
   * metres in the bay; the turntable disc is r 3.65 at the origin. */
  const STUDIO_PLAN = [
    // DJ booth, right of the turntable, facing the car
    ['djtable', 5.4, -3.2, 0.78, -0.9],
    ['djdeck',  5.4, -3.2, 0.80, -0.9],
    ['monitor', 6.1, -4.0, 0.44, -0.7],
    ['casque',  5.0, -2.9, 0.82, -0.9],
    // engineering desk, left, with the laptop open on it
    ['desk',   -5.8, -3.0, 0.76,  1.25],
    ['laptop', -5.7, -3.0, 0.78,  1.25],
    // kit storage
    ['drawer',  8.3,  0.4, 0.72, -1.45],
    ['crate',  -8.4, -0.8, 0.44,  0.30],
    ['crate',  -8.4, -1.6, 0.44, -0.15]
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
      const [alias, x, z, h, yaw] = row;
      // 'djtable' is the desk reused as the booth plinth.
      const real = alias === 'djtable' ? 'desk' : map[alias];
      if (!real) return;
      extra.push(['studio_' + alias, real, x, z, h, yaw]);
    });
    return { map, extra, plan };
  }

  function placeInto(group, obj, x, z, h, yaw) {
    const THREE = state.THREE;
    if (!obj) return null;
    // Re-normalise to the requested height so a shared model can appear at two
    // different sizes (desk as desk vs desk as booth).
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    if (h && size.y > 0.0001) obj.scale.multiplyScalar(h / size.y);
    obj.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(obj);
    obj.position.x += x - (b2.min.x + b2.max.x) / 2;
    obj.position.z += z - (b2.min.z + b2.max.z) / 2;
    obj.position.y += -b2.min.y;
    obj.rotation.y = yaw || 0;
    group.add(obj);
    return obj;
  }

  function mountGarage() {
    if (state.garageLoaded) return;
    const g = window.__nitrousGarage;
    if (!g) return;
    state.garageLoaded = true;

    const host = new state.THREE.Group();
    host.name = 'nitrous-studio-kit';
    g.add(host);

    const { extra } = planEntries();
    // One model may be referenced by several rows (desk twice), so group the
    // placements by underlying asset to reuse each loaded clone.
    const byAsset = new Map();
    extra.forEach((row) => {
      const [key, asset, x, z, h, yaw] = row;
      if (!byAsset.has(asset)) byAsset.set(asset, []);
      byAsset.get(asset).push([key, x, z, h, yaw]);
    });

    byAsset.forEach((rows, asset) => {
      get(asset, (obj) => {
        if (!obj) return;
        rows.forEach(([key, x, z, h, yaw]) => {
          placeInto(host, obj.clone(true), x, z, h, yaw);
        });
        // Jacket gets hung on the wall rather than standing on the floor.
        if (asset === 'jacket') window.__nitrousStudioJacket = host;
      });
    });

    // Keep them out of the way when the race starts.
    window.__nitrousStudioHost = host;
  }

  function mountRoute() {
    if (state.routeLoaded) return;
    const race = window.__nitrousRace;
    if (!race) return;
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
  }

  function boot() {
    // threeKit is published by the bundler shim; grab it once it exists.
    const grab = (n) => {
      if ((n || 0) > 200) return;
      // mg-core loads three as ESM and passes it to mount() as ctx.threeKit,
      // which the bundle re-publishes on the window for exactly this kind of
      // late addition.
      const kit = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
      if (kit && kit.THREE && kit.GLTFLoader) {
        state.THREE = kit.THREE;
        state.kit = kit;
        mountGarage();
        mountRoute();
        return;
      }
      setTimeout(() => grab((n || 0) + 1), 50);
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
