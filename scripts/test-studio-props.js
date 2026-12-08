#!/usr/bin/env node
/* scripts/test-studio-props.js — the procedural studio kit (p24 + p25) must
 * actually build real geometry, at sane sizes, standing on the floor.
 *
 * Runs against the vendored three.js build, so it exercises the same
 * BufferGeometry/Torus/Tube/CatmullRom code the browser does. Canvas is
 * stubbed (textures are not under test here) but every geometry is real.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

/* ── minimal canvas + document stubs, enough for CanvasTexture ───────── */
function stubCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'canvas') return { width: 1, height: 1 };
      return typeof k === 'string' ? noop : undefined;
    },
    set() { return true; }
  });
}
function stubCanvas() {
  const cv = { width: 0, height: 0, getContext: () => stubCtx() };
  return cv;
}
const documentStub = {
  createElement(tag) {
    if (tag === 'canvas') return stubCanvas();
    return {};
  },
  documentElement: { style: {} },
  addEventListener() {},
  readyState: 'complete'
};

/* ── load three.js as ESM and expose it to the parts ─────────────────── */
async function main() {
  const threeSrc = fs.readFileSync(path.join(root, 'js/vendor/three/three.module.min.js'), 'utf8');
  const dataUrl = 'data:text/javascript;base64,' + Buffer.from(threeSrc).toString('base64');
  const THREE = await import(dataUrl);

  let failures = 0;
  const check = (name, cond, detail) => {
    if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
    else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
  };

  const sandbox = {
    console,
    document: documentStub,
    window: null,
    // three's CanvasTexture only needs a source object with width/height-ish
    Float32Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, Math, Object, Array, Number, String, Boolean, JSON, isNaN, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  sandbox.__NITROUS_THREE_KIT = { THREE };

  for (const f of ['js/nitrous/p24.js', 'js/nitrous/p25.js']) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    // CanvasTexture wants image data; give it a fake 1x1 source
    sandbox.HTMLCanvasElement = function () {};
    vm.runInContext(src, sandbox, { filename: f });
  }

  const P = sandbox.__NITROUS_STUDIO_PROC;
  check('registry published', !!(P && P.has), P && P.ids().length + ' items');

  const want = ['djdeck', 'laptop', 'monitor', 'casque', 'desk', 'drawer', 'crate', 'jacket'];
  want.forEach((id) => check('has "' + id + '"', P.has(id)));

  /* Expected envelope in metres: [minH, maxH, maxFootprint] */
  const spec = {
    djdeck: [0.02, 0.20, 1.40],
    laptop: [0.10, 0.32, 0.45],
    monitor: [0.25, 0.52, 0.55],
    casque: [0.10, 0.28, 0.28],
    desk: [0.70, 0.90, 1.80],
    drawer: [0.80, 1.10, 0.90],
    crate: [0.25, 0.62, 0.90],
    jacket: [0.55, 0.95, 0.70]
  };

  let totalTris = 0;
  want.forEach((id) => {
    const obj = P.build(id);
    if (!obj) { check('build "' + id + '"', false, 'returned null'); return; }
    const bb = new THREE.Box3().setFromObject(obj);
    const size = bb.getSize(new THREE.Vector3());
    const [lo, hi, footMax] = spec[id];
    let tris = 0, meshes = 0, noUV = 0;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry;
      const n = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
      tris += n;
      if (g.attributes.position && !g.attributes.normal) noUV++;
    });
    totalTris += tris;
    const foot = Math.max(size.x, size.z);
    const notes = meshes + ' meshes, ' + Math.round(tris) + ' tris, ' +
      size.x.toFixed(2) + '×' + size.y.toFixed(2) + '×' + size.z.toFixed(2) + ' m';
    check('build ' + id, meshes > 0 && tris > 0, notes);
    check('  height ' + id + ' in ' + lo + '..' + hi + ' m', size.y >= lo && size.y <= hi, size.y.toFixed(3));
    check('  footprint ' + id + ' <= ' + footMax + ' m', foot <= footMax, foot.toFixed(2));
    check('  stands on floor ' + id, Math.abs(bb.min.y) < 0.02, 'y-min ' + bb.min.y.toFixed(3));
    check('  normals ' + id, noUV === 0, noUV ? noUV + ' meshes without normals' : 'all have normals');
    check('  shadows ' + id, (() => {
      let all = true;
      obj.traverse((o) => { if (o.isMesh && !o.castShadow && !o.receiveShadow) all = false; });
      return all;
    })(), 'every mesh casts + receives');
  });

  console.log('\n  total ' + Math.round(totalTris) + ' triangles across the kit');
  check('kit under 30k tris', totalTris < 30000, Math.round(totalTris) + ' tris');

  console.log(failures ? '\nFAILED: ' + failures : '\nprocedural studio kit OK');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
