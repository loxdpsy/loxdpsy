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
    'Hero car: Porsche 919 Hybrid Evo by Amerbiy (CC-BY-4.0)',
    'Spare car: Porsche 911 Carrera 4S by Karol Miklas (CC-BY-SA-4.0)'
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
        upgradeMaterials(THREE_, root, entry);
        root.traverse(function (o) {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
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

  /* ── Material upgrade ──────────────────────────────────────────────────
   * The CC0 packs ship MeshLambert/MeshStandard materials with no roughness,
   * no metalness and flat vertex colours. Dropped into a scene with real
   * image-based lighting they read as untextured plastic — the "game engine
   * placeholder" look. This rewrites them in place:
   *
   *   - MeshBasic/Lambert  -> MeshStandard (so they receive light and IBL)
   *   - a roughness/metalness preset per class of object (foliage, concrete,
   *     painted metal, glass, fabric), so a tree is not chrome and a drum is
   *     not cloth
   *   - sRGB + anisotropy on every map, and mipmaps for the palette atlases
   *   - DoubleSide only where the geometry is single-sided foliage cards
   */
  var MATERIAL_PRESETS = {
    foliage: { roughness: 0.92, metalness: 0.0, flatShading: false },
    concrete: { roughness: 0.88, metalness: 0.04 },
    paintedMetal: { roughness: 0.38, metalness: 0.62 },
    bareMetal: { roughness: 0.28, metalness: 0.9 },
    fabric: { roughness: 0.95, metalness: 0.0 },
    wood: { roughness: 0.74, metalness: 0.02 },
    glass: { roughness: 0.06, metalness: 0.4 }
  };

  function presetFor(entry, meshName) {
    var id = (entry && entry.id) || '';
    var n = String(meshName || '').toLowerCase();
    if (/pine|oak|palm|bush|tree|grass|leaf|foliage/.test(id + ' ' + n)) return MATERIAL_PRESETS.foliage;
    if (/glass|window/.test(n)) return MATERIAL_PRESETS.glass;
    if (/truck|lamp|jack|shelf|drawer|tool/.test(id + ' ' + n)) return MATERIAL_PRESETS.paintedMetal;
    if (/couch|chair|table/.test(id + ' ' + n)) return MATERIAL_PRESETS.fabric;
    if (/bookshelf|wood/.test(id + ' ' + n)) return MATERIAL_PRESETS.wood;
    return MATERIAL_PRESETS.concrete;
  }

  function tuneTexture(THREE_, tex, maxAniso) {
    if (!tex) return tex;
    if (tex.colorSpace !== undefined && THREE_.SRGBColorSpace) {
      tex.colorSpace = THREE_.SRGBColorSpace;
    }
    if (maxAniso && tex.anisotropy !== undefined) tex.anisotropy = maxAniso;
    if (tex.generateMipmaps !== undefined) tex.generateMipmaps = true;
    if (tex.minFilter !== undefined && THREE_.LinearMipmapLinearFilter) {
      tex.minFilter = THREE_.LinearMipmapLinearFilter;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function upgradeMaterials(THREE_, root, entry) {
    if (!THREE_ || !THREE_.MeshStandardMaterial) return;
    var maxAniso = (window.__NITROUS_MAX_ANISO || 8);
    var seen = new Map();

    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      var out = mats.map(function (m) {
        if (!m) return m;
        if (seen.has(m)) return seen.get(m);
        var preset = presetFor(entry, o.name);

        // Already a standard material: keep its maps, fill in the gaps.
        var std;
        if (m.isMeshStandardMaterial) {
          std = m.clone();
          if (std.roughness === undefined || std.roughness === 1) std.roughness = preset.roughness;
          if (std.metalness === undefined) std.metalness = preset.metalness;
        } else {
          std = new THREE_.MeshStandardMaterial({
            color: m.color ? m.color.clone() : new THREE_.Color(0xffffff),
            map: m.map || null,
            transparent: !!m.transparent,
            opacity: m.opacity === undefined ? 1 : m.opacity,
            alphaTest: m.alphaTest || 0,
            side: m.side,
            roughness: preset.roughness,
            metalness: preset.metalness,
            vertexColors: !!m.vertexColors
          });
        }
        if (std.map) tuneTexture(THREE_, std.map, maxAniso);
        if (std.emissiveMap) tuneTexture(THREE_, std.emissiveMap, maxAniso);

        // Foliage cards and thin planes need both faces; solid props do not.
        var isFoliage = preset === MATERIAL_PRESETS.foliage;
        std.side = isFoliage ? THREE_.DoubleSide : THREE_.FrontSide;
        // Palette-atlas props look better with a touch of emissive lift so
        // their colour survives a dark night stage.
        if (preset === MATERIAL_PRESETS.paintedMetal && !std.emissiveMap && std.emissive) {
          std.emissive = new THREE_.Color(0x0b0d12);
          std.emissiveIntensity = 1;
        }
        std.needsUpdate = true;
        seen.set(m, std);
        return std;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    });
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
