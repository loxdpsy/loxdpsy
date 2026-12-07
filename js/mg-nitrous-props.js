/* js/mg-nitrous-props.js — CC0 GLB catalog for the NITROUS garage + highway
 *
 * All models are hand-authored CC0 packs, self-hosted under
 * assets/models/props/ (see the README there for per-file credits):
 *   - Quaternius "Ultimate House Interior Pack" (CC0) -> studio props
 *   - Kenney "City Kit" / "Racing Kit" (CC0/MIT)      -> dealer + route props
 * Khronos sample models are only a last-resort CDN fallback.
 *
 * No proprietary dontoliver.com meshes are used anywhere here.
 */
(function () {
  'use strict';

  var LOCAL = 'assets/models/props/';

  // Each entry: id, url (relative to site root), scale, where, and a short
  // human label used by the garage UI + credits panel.
  window.__NITROUS_PROP_CATALOG = [
    { id: 'speaker',  label: 'Studio monitor',      url: LOCAL + 'bookshelf.glb', scale: 1.6,  where: 'garage' },
    { id: 'chair',    label: 'Pit chair',           url: LOCAL + 'chair.glb',     scale: 1.5,  where: 'garage' },
    { id: 'table',    label: 'Engineer table',      url: LOCAL + 'table.glb',     scale: 1.5,  where: 'garage' },
    { id: 'plant',    label: 'Bay planter',         url: LOCAL + 'plant.glb',     scale: 1.5,  where: 'garage' },
    { id: 'lamp',     label: 'Floor lamp',          url: LOCAL + 'lamp.glb',      scale: 1.6,  where: 'garage' },
    { id: 'couch',    label: 'Driver lounge',       url: LOCAL + 'couch.glb',     scale: 1.6,  where: 'garage' },
    { id: 'shelf',    label: 'Parts shelving',      url: LOCAL + 'shelf.glb',     scale: 1.6,  where: 'garage' },
    { id: 'bookshelf',label: 'Media wall',          url: LOCAL + 'bookshelf.glb', scale: 1.5,  where: 'garage' },
    // Garage dressing: the bay needs a lot more than furniture, so the city
    // kit doubles as garage architecture (planters, kerbs, back-lot blocks).
    { id: 'planter',  label: 'Concrete planter',    url: LOCAL + 'pavement.glb',  scale: 1.0,  where: 'garage' },
    { id: 'block',    label: 'Back-lot block',      url: LOCAL + 'building-b.glb',scale: 1.0,  where: 'garage' },
    { id: 'bush',     label: 'Bay greenery',        url: LOCAL + 'bush.glb',      scale: 1.0,  where: 'garage' },
    { id: 'pitpad',   label: 'Pit-lane pad',        url: LOCAL + 'road-straight.glb', scale: 1.0, where: 'garage' },
    // Route dressing. Real CC0 trees replace the stylised Kenney "grass-trees"
    // blobs, and the city blocks come from four distinct building models so a
    // skyline is not the same box repeated.
    { id: 'trees',    label: 'Roadside trees',      url: LOCAL + 'trees.glb',     scale: 1.0,  where: 'route' },
    { id: 'pine',     label: 'Pine',                url: LOCAL + 'tree-pine.glb', scale: 1.0,  where: 'route' },
    { id: 'oak',      label: 'Broadleaf tree',      url: LOCAL + 'tree-common.glb', scale: 1.0, where: 'route' },
    { id: 'palm',     label: 'Palm',                url: LOCAL + 'tree-palm.glb', scale: 1.0,  where: 'route' },
    { id: 'bush',     label: 'Roadside bush',       url: LOCAL + 'bush.glb',      scale: 1.0,  where: 'route' },
    { id: 'building', label: 'City block',          url: LOCAL + 'building.glb',  scale: 1.0,  where: 'route' },
    { id: 'blockA',   label: 'City block A',        url: LOCAL + 'building-a.glb',scale: 1.0,  where: 'route' },
    { id: 'tower2',   label: 'City tower',          url: LOCAL + 'building-b.glb',scale: 1.0,  where: 'route' },
    { id: 'blockC',   label: 'City block C',        url: LOCAL + 'building-c.glb',scale: 1.0,  where: 'route' },
    { id: 'blockD',   label: 'City block D',        url: LOCAL + 'building-d.glb',scale: 1.0,  where: 'route' },
    { id: 'pavement', label: 'Kerbed pavement',     url: LOCAL + 'pavement.glb',  scale: 1.0,  where: 'route' },
    { id: 'roadseg',  label: 'Road segment',        url: LOCAL + 'road-straight.glb', scale: 1.0, where: 'route' }
  ];

  // The photographed N-DISC pickup face (transparent PNG, supplied by the shop).
  window.__NITROUS_COIN_PNG = 'assets/models/props/ndisc-coin.png';

  window.__NITROUS_PROP_LOCAL = window.__NITROUS_PROP_CATALOG;
  window.__NITROUS_PROP_CREDITS = [
    'Studio props: Quaternius Ultimate House Interior Pack (CC0-1.0)',
    'City + support vehicles: Kenney City Kit / Racing Kit (CC0 / MIT)',
    'Trees + foliage: Quaternius Nature Pack (CC0-1.0)',
    'Hero car: Porsche 911 Carrera 4S by Karol Miklas (CC-BY-SA-4.0)'
  ];

  // Placeholder constants kept for older hotfix snippets that looked them up.
  window.__NITROUS_PROP_CREDIT = window.__NITROUS_PROP_CREDITS.join(' · ');

  var cache = Object.create(null);
  var loading = Object.create(null);

  /**
   * Load a single catalog entry.
   * @param {object} THREE  three.js namespace
   * @param {object} loader GLTFLoader instance
   * @param {object} entry  catalog row
   * @param {function} onOk (object3D, gltf)
   * @param {function} onErr (error)
   * @param {function} [fitH] optional normalization height in metres
   */
  function one(THREE, loader, entry, onOk, onErr, fitH) {
    if (!loader || !entry || !entry.url) {
      if (onErr) onErr(new Error('missing loader/entry'));
      return;
    }
    var key = entry.url + '|' + (fitH || 0);
    if (cache[key]) {
      var clone = cloneTree(THREE, cache[key]);
      if (onOk) onOk(clone, null);
      return;
    }
    if (loading[key]) {
      loading[key].push({ onOk: onOk, onErr: onErr });
      return;
    }
    loading[key] = [];

    loader.load(
      entry.url,
      function (gltf) {
        var root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!root) {
          flush(key, new Error('empty gltf ' + entry.url));
          return;
        }
        let THREE_ = THREE;
        var box = new THREE_.Box3().setFromObject(root);
        var size = box.getSize(new THREE_.Vector3());
        var s = entry.scale || 1;
        if (fitH && size.y > 0.0001) s = fitH / size.y;
        root.scale.setScalar(s);
        root.updateMatrixWorld(true);
        box.setFromObject(root);
        // Drop to floor and center on X/Z so props never float or sink.
        root.position.x -= (box.min.x + box.max.x) / 2;
        root.position.z -= (box.min.z + box.max.z) / 2;
        root.position.y -= box.min.y;
        root.traverse(function (o) {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) o.material.side = THREE_.DoubleSide;
        });
        cache[key] = root;
        if (onOk) onOk(cloneTree(THREE, root), gltf);
        flush(key, null);
      },
      undefined,
      function (err) {
        flush(key, err || new Error('load failed ' + entry.url));
      }
    );
  }

  function flush(key, err) {
    var waiters = loading[key] || [];
    delete loading[key];
    waiters.forEach(function (w) {
      if (err) { if (w.onErr) w.onErr(err); }
      else if (w.onOk) w.onOk(null, null);
    });
  }

  function cloneTree(THREE, root) {
    var c = root.clone(true);
    c.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return c;
  }

  /**
   * Load several entries, calling back once all settled.
   * @param {object} THREE
   * @param {object} loader
   * @param {Array}  list catalog rows
   * @param {function} onEach (entry, object3D) — object3D is null on failure
   * @param {function} onDone (loadedCount, total)
   */
  function many(THREE, loader, list, onEach, onDone, fitH) {
    var total = list.length;
    var done = 0;
    var ok = 0;
    if (!total) { if (onDone) onDone(0, 0); return; }
    list.forEach(function (entry) {
      one(THREE, loader, entry, function (obj) {
        if (obj) ok++;
        if (onEach) { try { onEach(entry, obj); } catch (e) {} }
        if (++done === total && onDone) onDone(ok, total);
      }, function () {
        if (onEach) { try { onEach(entry, null); } catch (e) {} }
        if (++done === total && onDone) onDone(ok, total);
      }, fitH);
    });
  }

  window.__NITROUS_LOAD_PROP = function (THREE, loader, entry, onOk, onErr) {
    return one(THREE, loader, entry, onOk, onErr, entry && entry.fitH);
  };
  window.__NITROUS_LOAD_PROPS = many;
})();
