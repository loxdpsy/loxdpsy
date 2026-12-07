/* mg-nitrous-props.js — Free CC0 / sample GLB catalog for garage + route
 * Sources (hand-authored packs, NOT AI):
 *   - Khronos glTF-Sample-Models (Apache/BSD-style sample license)
 *   - modelviewer.dev shared assets
 *   - Prefer Kenney / Quaternius CC0 when self-hosted under assets/models/props/
 * Official dontoliver.com meshes are NOT used (proprietary).
 */
(function () {
  'use strict';
  var CDN = 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/';
  window.__NITROUS_PROP_CATALOG = [
    {
      id: 'duck',
      label: 'Display duck (Khronos sample)',
      url: CDN + 'Duck/glTF-Binary/Duck.glb',
      scale: 0.5,
      where: 'garage'
    },
    {
      id: 'cesium-man',
      label: 'Mannequin stand-in (Khronos)',
      url: CDN + 'CesiumMan/glTF-Binary/CesiumMan.glb',
      scale: 1.1,
      where: 'garage'
    },
    {
      id: 'milk-truck',
      label: 'Service truck (Khronos)',
      url: CDN + 'CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb',
      scale: 0.45,
      where: 'garage'
    },
    {
      id: 'box-textured',
      label: 'Pedestal cube (Khronos)',
      url: CDN + 'BoxTextured/glTF-Binary/BoxTextured.glb',
      scale: 0.7,
      where: 'garage'
    },
    {
      id: 'robot',
      label: 'Studio robot (modelviewer shared)',
      url: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb',
      scale: 0.5,
      where: 'garage'
    },
    {
      id: 'boombox',
      label: 'Boom box (Khronos sample)',
      url: CDN + 'BoomBox/glTF-Binary/BoomBox.glb',
      scale: 8,
      where: 'garage'
    }
  ];

  // Recommended self-host (download once, CC0, place under assets/models/props/):
  //   Kenney Furniture Kit / Nature Kit — https://kenney.nl/assets
  //   Quaternius Ultimate Interiors — https://quaternius.com
  //   Low Poly City Kit — https://github.com/kayquer/kit-cidade-lowpoly
  window.__NITROUS_PROP_LOCAL = [
    { id: 'chair', url: 'assets/models/props/chair.glb', scale: 1 },
    { id: 'speaker', url: 'assets/models/props/speaker.glb', scale: 1 },
    { id: 'plant', url: 'assets/models/props/plant.glb', scale: 1 },
    { id: 'table', url: 'assets/models/props/table.glb', scale: 1 },
    { id: 'tree', url: 'assets/models/props/tree.glb', scale: 1 },
    { id: 'building', url: 'assets/models/props/building.glb', scale: 1 }
  ];

  window.__NITROUS_LOAD_PROP = function (THREE, loader, entry, onOk, onErr) {
    if (!loader || !entry || !entry.url) {
      if (onErr) onErr(new Error('missing loader/entry'));
      return;
    }
    loader.load(
      entry.url,
      function (gltf) {
        var root = gltf.scene || gltf.scenes[0];
        if (!root) {
          if (onErr) onErr(new Error('empty gltf'));
          return;
        }
        var s = entry.scale || 1;
        root.scale.setScalar(s);
        root.traverse(function (o) {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        if (onOk) onOk(root, gltf);
      },
      undefined,
      function (e) {
        if (onErr) onErr(e);
      }
    );
  };
})();
