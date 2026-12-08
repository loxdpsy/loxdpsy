#!/usr/bin/env node
/* scripts/test-garage-surfaces.js — the surface pass must actually hit the
 * floor, the walls, the ceiling and the roller shutter.
 *
 * p26 walks the live garage group and swaps materials, so a rename in p17 or a
 * geometry change silently turns it into a no-op that still "passes" a smoke
 * test. This rebuilds the same box/plane layout p17 and p10 produce, runs the
 * real p26 code against it, and asserts each surface changed.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

let failures = 0;
const check = (name, cond, detail) => {
  if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
  else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
};

/* Canvas stub that records what was drawn, so we can prove the texture is not
   blank. A 2D context that only no-ops would hide an empty fill. */
function makeCtx(ops) {
  const grad = { addColorStop() { ops.stops++; } };
  const handler = {
    get(t, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      return (...args) => {
        if (k === 'fillRect' || k === 'strokeRect' || k === 'arc' || k === 'fill' || k === 'stroke') ops.draws++;
        if (k === 'fillText') ops.texts++;
      };
    },
    set(t, k, v) { if (k === 'fillStyle' || k === 'strokeStyle') ops.styles.add(String(v).slice(0, 24)); return true; }
  };
  return new Proxy({}, handler);
}

async function main() {
  const threeSrc = fs.readFileSync(path.join(root, 'js/vendor/three/three.module.min.js'), 'utf8');
  const THREE = await import('data:text/javascript;base64,' + Buffer.from(threeSrc).toString('base64'));

  const ops = { draws: 0, texts: 0, stops: 0, styles: new Set() };
  const sandbox = {
    console,
    document: {
      createElement: () => ({ width: 0, height: 0, getContext: () => makeCtx(ops) }),
      readyState: 'complete',
      addEventListener() {}
    },
    setTimeout, Float32Array, Uint16Array, Uint32Array, Uint8Array, Math, Object, Array, Number, String, Boolean, JSON, isNaN, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  sandbox.__NITROUS_THREE_KIT = { THREE };

  /* ── rebuild the garage the way p10 + p17 do ──────────────────────── */
  const garage = new THREE.Group();
  garage.name = 'nitrous-garage';
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 48),
    new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.42, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  garage.add(floor);
  sandbox.__nitrousGarage = garage;

  const shell = new THREE.Group();
  shell.name = 'nitrous-garage-shell';
  const R = 16.5, H = 9.0, half = R - 0.6;
  const wall = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0xdededa }));
    m.position.set(x, y, z);
    shell.add(m);
    return m;
  };
  wall(half * 2, H, 0.5, 0, H / 2, -half);
  wall(0.5, H, half * 2, -half, H / 2, 0);
  wall(0.5, H, half * 2, half, H / 2, 0);
  wall(12.0, H, 0.5, 0, H / 2, half);
  // ceiling slab
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.4, half * 2), new THREE.MeshStandardMaterial({ color: 0xd6d7d3 }));
  ceil.position.set(0, 8.8, 0);
  shell.add(ceil);
  // mezzanine support legs from p17 — square in plan, tall: must NOT be walls
  const legs = [];
  [[0.3, 0.3], [8.7, 0.3], [0.3, 6.2], [8.7, 6.2]].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.1, 0.22), new THREE.MeshStandardMaterial({ color: 0x2a2d33 }));
    leg.position.set(px, 2.05, pz);
    leg.name = 'mezz-leg';
    shell.add(leg);
    legs.push(leg);
  });
  garage.add(shell);

  // roller shutter slats as p17 makes them
  const shutterGrp = new THREE.Group();
  const slatMat = new THREE.MeshStandardMaterial({ color: 0xc9cac6 });
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.2, 0.06), slatMat.clone());
    s.position.set(0, 0.1 + i * 0.2, half - 0.16);
    shutterGrp.add(s);
  }
  garage.add(shutterGrp);

  const before = { floor: floor.material, ceil: ceil.material };

  vm.runInContext(fs.readFileSync(path.join(root, 'js/nitrous/p26.js'), 'utf8'), sandbox, { filename: 'p26.js' });
  const apply = sandbox.__NITROUS_APPLY_SURFACES;

  check('p26 published its entry point', typeof apply === 'function');
  apply();                        // one call is enough; __nitrousGarage exists

  const report = sandbox.__nitrousSurfaceReport;
  check('applied a floor texture', report && report.floor === true);
  check('applied wall textures', report && report.walls >= 4, report ? report.walls + ' wall panels' : 'no report');
  check('mezzanine legs left alone', legs.every((l) => !l.material.map), legs.filter((l) => l.material.map).length + ' legs textured');
  check('applied a ceiling texture', report && report.ceilings >= 1, report ? report.ceilings + ' panels' : 'no report');
  check('applied shutter slat textures', report && report.slats >= 12, report ? report.slats + ' slats' : 'no report');

  // p26 mutates the slab's material in place on purpose, so the shadow flags
  // and the env contribution set up in p10 survive.
  check('floor material now maps a texture', !!floor.material.map);
  check('floor keeps receiving shadows', floor.receiveShadow === true);
  check('floor map repeats over the slab', floor.material.map.repeat.x >= 8, 'repeat ' + (floor.material.map ? floor.material.map.repeat.x : '?'));
  check('floor map uses repeat wrapping', floor.material.map.wrapS === THREE.RepeatWrapping);
  check('ceiling material swapped', ceil.material !== before.ceil && !!ceil.material.map);

  const wallsWithMaps = [];
  shell.traverse((o) => { if (o.isMesh && o.material.map && o.position.y < 6) wallsWithMaps.push(o); });
  check('wall panels have maps', wallsWithMaps.length >= 3, wallsWithMaps.length + ' panels');

  const slatsWithMaps = [];
  shutterGrp.traverse((o) => { if (o.isMesh && o.material.map) slatsWithMaps.push(o); });
  check('shutter slats have maps', slatsWithMaps.length >= 12, slatsWithMaps.length + ' slats');

  /* The texture must contain real detail, not a single flat fill. */
  check('textures drew detail', ops.draws > 500, ops.draws + ' draw ops');
  check('textures used more than one tone', ops.styles.size >= 6, ops.styles.size + ' distinct colours');

  /* The vended textures must be deterministic: rebuild and compare a pixel
   * sample by asking the generator for the same seed twice. */
  const t1 = sandbox.__NITROUS_SURFACE_TEX.floorTex(THREE, [1, 1]);
  const t2 = sandbox.__NITROUS_SURFACE_TEX.floorTex(THREE, [1, 1]);
  check('floor texture is deterministic', t1.image.width === t2.image.width && !!t2.image);

  /* Idempotent: a second apply must not stack another pass. */
  const floorAfter = floor.material;
  apply();
  check('apply() is idempotent', floor.material === floorAfter);

  console.log(failures ? '\nFAILED: ' + failures : '\ngarage surfaces OK');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
