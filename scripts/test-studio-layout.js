#!/usr/bin/env node
/* scripts/test-studio-layout.js — the studio kit has to physically fit the bay.
 *
 * Builds every item with the procedural builders at the real scale the plan
 * asks for, places them exactly the way p23's placeInto() does (scale to the
 * requested height, yaw, then centre), and then checks the result against the
 * garage shell from p17:
 *
 *   - nothing pokes through a wall (|x|, |z| <= half - wall clearance)
 *   - nothing sits inside the turntable disc (r 3.65 at the origin)
 *   - nothing floats: y-min is on the floor or on its declared `base`
 *   - the deck / laptop / monitor / casque actually rest on their support
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function stubCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      return typeof k === 'string' ? noop : undefined;
    },
    set() { return true; }
  });
}

async function main() {
  const threeSrc = fs.readFileSync(path.join(root, 'js/vendor/three/three.module.min.js'), 'utf8');
  const THREE = await import('data:text/javascript;base64,' + Buffer.from(threeSrc).toString('base64'));

  let failures = 0;
  const check = (name, cond, detail) => {
    if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
    else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
  };

  const sandbox = {
    console, document: { createElement: () => ({ width: 0, height: 0, getContext: stubCtx }) },
    Float32Array, Uint16Array, Uint32Array, Uint8Array, Math, Object, Array, Number, String, Boolean, JSON, isNaN, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  sandbox.__NITROUS_THREE_KIT = { THREE };
  for (const f of ['js/nitrous/p24.js', 'js/nitrous/p25.js']) {
    sandbox.HTMLCanvasElement = function () {};
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  }
  const P = sandbox.__NITROUS_STUDIO_PROC;

  /* pull STUDIO_PLAN straight out of p23 so the test tracks the real layout */
  const p23 = fs.readFileSync(path.join(root, 'js/nitrous/p23.js'), 'utf8');
  const planSrc = p23.slice(p23.indexOf('const STUDIO_PLAN = ['), p23.indexOf('];', p23.indexOf('const STUDIO_PLAN = [')) + 2);
  const plan = vm.runInNewContext(planSrc.replace('const STUDIO_PLAN =', '') + ';', {});
  check('read STUDIO_PLAN from p23', plan.length === 9, plan.length + ' rows');

  const aliasToId = { djtable: 'desk', djdeck: 'djdeck', monitor: 'monitor', casque: 'casque', desk: 'desk', laptop: 'laptop', drawer: 'drawer', crate: 'crate', jacket: 'jacket' };

  /* Garage shell (p17): radius 16.5, walls at half = 15.9, wall thickness 0.5 */
  const HALF = 15.9;
  const WALL_CLEAR = 0.30;        // keep furniture this far off the plaster
  const TURNTABLE_R = 3.65;

  function placeInto(obj, x, z, h, yaw, base) {
    obj.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    if (h && size.y > 0.0001) obj.scale.multiplyScalar(h / size.y);
    obj.updateMatrixWorld(true);
    obj.rotation.y = yaw || 0;
    obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(obj);
    obj.position.x += x - (b.min.x + b.max.x) / 2;
    obj.position.z += z - (b.min.z + b.max.z) / 2;
    obj.position.y += -b.min.y + (base || 0);
    obj.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(obj);
  }

  const placed = [];
  plan.forEach(([alias, x, z, h, yaw, base]) => {
    const id = aliasToId[alias];
    const obj = P.build(id);
    if (!obj) { check('build ' + alias, false, 'null'); return; }
    const bb = placeInto(obj, x, z, h, yaw, base);
    placed.push({ alias, id, x, z, h, base: base || 0, bb });
  });

  placed.forEach(({ alias, x, z, h, base, bb }) => {
    const size = bb.getSize(new THREE.Vector3());
    const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    const notes = 'centre ' + cx.toFixed(2) + ', ' + cz.toFixed(2) +
      ' · ' + size.x.toFixed(2) + '×' + size.y.toFixed(2) + '×' + size.z.toFixed(2) +
      ' · y ' + bb.min.y.toFixed(2) + '..' + bb.max.y.toFixed(2);

    check(alias + ' inside the walls', bb.max.x < HALF - WALL_CLEAR && bb.min.x > -(HALF - WALL_CLEAR) &&
      bb.max.z < HALF - WALL_CLEAR && bb.min.z > -(HALF - WALL_CLEAR), notes);

    // the turntable plus a margin for the car's overhang
    const nearest = Math.hypot(
      Math.max(bb.min.x, Math.min(0, bb.max.x)),
      Math.max(bb.min.z, Math.min(0, bb.max.z))
    );
    check(alias + ' clear of the turntable', nearest >= TURNTABLE_R, 'nearest point r ' + nearest.toFixed(2));

    check(alias + ' not floating', Math.abs(bb.min.y - base) < 0.02,
      'y-min ' + bb.min.y.toFixed(3) + ' vs base ' + base.toFixed(2));

    check(alias + ' reached its target height', Math.abs(size.y - h) < 0.03,
      size.y.toFixed(3) + ' vs ' + h);
  });

  /* Support islands: deck on the booth, laptop on the desk, monitor behind
   * the deck, casque on the booth edge. Their y-min must equal the support's
   * top surface, within a centimetre. */
  const byAlias = Object.fromEntries(placed.map((p) => [p.alias, p]));
  const supports = [
    ['djdeck', 'djtable'],
    ['monitor', 'djtable'],
    ['laptop', 'desk'],
    ['casque', 'djtable']
  ];
  supports.forEach(([a, s]) => {
    const A = byAlias[a], S = byAlias[s];
    if (!A || !S) { check(a + ' supported by ' + s, false, 'missing'); return; }
    check(a + ' rests on ' + s, Math.abs(A.bb.min.y - S.bb.max.y) < 0.02,
      A.bb.min.y.toFixed(3) + ' vs top ' + S.bb.max.y.toFixed(3));
  });

  /* Overlap: nothing but the intended stacks may intersect in plan view. */
  let overlaps = 0;
  const allowed = new Set(['djdeck|djtable', 'monitor|djtable', 'casque|djtable', 'laptop|desk']);
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const A = placed[i], B = placed[j];
      if (allowed.has(A.alias + '|' + B.alias) || allowed.has(B.alias + '|' + A.alias)) continue;
      const ox = Math.min(A.bb.max.x, B.bb.max.x) - Math.max(A.bb.min.x, B.bb.min.x);
      const oz = Math.min(A.bb.max.z, B.bb.max.z) - Math.max(A.bb.min.z, B.bb.min.z);
      const oy = Math.min(A.bb.max.y, B.bb.max.y) - Math.max(A.bb.min.y, B.bb.min.y);
      if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
        overlaps++;
        check(A.alias + ' vs ' + B.alias, false, 'overlap ' + ox.toFixed(2) + '×' + oy.toFixed(2) + '×' + oz.toFixed(2) + ' m');
      }
    }
  }
  if (!overlaps) console.log('  ok  no unintended intersections');

  console.log(failures ? '\nFAILED: ' + failures : '\nstudio layout OK');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
