/* ============================================================================
   js/mg-nitrous.js — #dontoliver NITROUS 3D Porsche Garage & Race (PR #58)
   EXACTLY ONE CAR matching dontoliver.com/pages/garage:
     - White No. 19 Porsche (2015 Le Mans 919 Hybrid tribute livery,
       vendored Draco+WebP porsche-911.glb w/ CC-BY-SA-4.0 credit + sculpted fallback)
   Performance Rewrite (~360 draw calls -> ~24 draw calls for locked 60 FPS):
     - Single dynamic curved wet-asphalt BufferGeometry road ribbon
     - Two single dynamic concrete barrier ribbons (left & right)
     - THREE.InstancedMesh for poles, LED lamps, dashed center stripes & skyline
     - Zero per-frame THREE.Color / Matrix4 allocations
     - Dirty-checked camera.updateProjectionMatrix() + adaptive DPR (<= 1.25)
     - Guaranteed crisp 2D perspective fallback if WebGL is unavailable
   Audio, Songs & Visual Effects for #dontoliver:
     - Procedural Web Audio flat-six synthesizer & NitrousSFX cues
     - Integrated opt-in NITROUS Track Deck (DT_VIDEOS YouTube nocookie audio)
     - Kinetic N2O slam wordmark + pressurized smoke plume spray on N2O!
   Zero AI images, zero emojis, zero Ferrari.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const SHOP_COVER = 'https://cdn.shopify.com/s/files/1/0658/5309/6100/files/NITROUSDIGITALALBUM.png?v=1796344643&width=900';
  const SHOP_SHARE = 'https://dontoliver.com/cdn/shop/files/nitrous_share_image.jpg?v=1794953949&width=1200';
  const PORSCHE_GLB_REL = 'assets/models/porsche-911.glb';
  const COIN_DATAURL = (typeof window !== 'undefined' && window.__NITROUS_COIN_DATAURL) || '';
  // Free CC-sample GLBs (Khronos Sample Models via jsDelivr) — always real 3D, never box primitives
  const PROP_GLB_CATALOG = [
    { id: 'duck', url: 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/Duck/glTF-Binary/Duck.glb', scale: 0.55 },
    { id: 'man', url: 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/CesiumMan/glTF-Binary/CesiumMan.glb', scale: 1.15 },
    { id: 'truck', url: 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb', scale: 0.55 },
    { id: 'robot', url: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb', scale: 0.55 },
    { id: 'box', url: 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/BoxTextured/glTF-Binary/BoxTextured.glb', scale: 0.85 }
  ];

  // PR #64: Official NITROUS-album-only YouTube track deck
  const DEFAULT_TRACKS = [
    { key: 'centerstage', id: 'N-qwhKyLDUc', num: '01', title: 'CENTERSTAGE',         sub: 'NITROUS · OFFICIAL' },
    { key: 'party',       id: 'fPmllLdiZCQ', num: '10', title: 'PARTY WITH THE BOYS', sub: 'NITROUS · OFFICIAL' },
    { key: 'vis1',        id: 'BfYd7ZEszDQ', num: '02', title: 'VOGUE // VISUAL I',   sub: 'NITROUS · 2026' },
    { key: 'vis2',        id: 'x5ECN1F3d6U', num: '05', title: 'MSG // VISUAL II',    sub: 'NITROUS · 2026' }
  ];

  // PARTIAL FILE - CONTINUE IN p02
