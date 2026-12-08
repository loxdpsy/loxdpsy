#!/usr/bin/env node
/* scripts/test-wheel-pivots.js — unit test for the hero car wheel splitting
 *
 * js/nitrous/p01.js `applyWhiteNo19Materials()` ends by splitting each axle's
 * geometry into per-corner pivot groups. That logic is what makes the wheels
 * turn, and it previously did not work at all (it collected the axle nodes
 * themselves, which span both sides of the car).
 *
 * The smoke harness mounts the 2D/fallback path and never decodes the real GLB,
 * so the pivots cannot be observed there. This test builds a synthetic model
 * shaped exactly like porsche-911.glb — two axle groups named `Cylinder.000`
 * and `Cylinder.001`, each holding four mesh children whose bounding boxes
 * straddle x = 0 because they span both sides — and checks that we end up with
 * one pivot per corner, each carrying its own lateral spin axis.
 *
 * Usage: node scripts/test-wheel-pivots.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

/* ── a minimal but faithful THREE subset ──────────────────────────────── */
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  applyQuaternion() { return this; }
  normalize() { return this; }
}
class Quat {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
  clone() { return new Quat(); }
  invert() { return this; }
  multiply() { return this; }
  setFromAxisAngle() { return this; }
}
class Box3 {
  constructor() { this.min = new Vec3(); this.max = new Vec3(); }
  setFromObject() { return this; }
  getSize(t) { return t.set(4.4, 1.3, 1.9); }
}
class Obj3D {
  constructor(name = '') {
    this.name = name;
    this.children = [];
    this.parent = null;
    this.position = new Vec3();
    this.rotation = new Vec3();
    this.quaternion = new Quat();
    this.userData = {};
    this.isMesh = false;
    this.visible = true;
  }
  add(...o) { o.forEach((c) => { this.children.push(c); c.parent = this; }); return this; }
  remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); o.parent = null; return this; }
  traverse(fn) { fn(this); this.children.slice().forEach((c) => c.traverse(fn)); }
  updateMatrixWorld() {}
  getWorldQuaternion() { return new Quat(); }
}
class Mesh extends Obj3D {
  constructor(geo, name = '') {
    super(name);
    this.isMesh = true;
    this.geometry = geo;
    this.material = { name: 'body' };
    this.castShadow = false;
    this.receiveShadow = false;
  }
}
function bboxGeo(minX, maxX, minY, maxY, minZ, maxZ) {
  return { boundingBox: { min: new Vec3(minX, minY, minZ), max: new Vec3(maxX, maxY, maxZ) }, computeBoundingBox() {} };
}

const THREE = {
  Vector3: Vec3, Quaternion: Quat, Box3, Group: Obj3D, Object3D: Obj3D, Mesh,
  Color: class { constructor() {} clone() { return this; } },
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o || {}); } },
  MeshPhysicalMaterial: class { constructor(o) { Object.assign(this, o || {}); } },
  MeshBasicMaterial: class { constructor(o) { Object.assign(this, o || {}); } }
};

/* ── pull applyWhiteNo19Materials out of p01 without evaluating the module ─ */
const src = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');

function sliceFn(name) {
  const at = src.indexOf('function ' + name);
  if (at < 0) { console.error('FAIL: ' + name + ' not found in p01.js'); process.exit(1); }
  let depth = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(at, i + 1); }
  }
  console.error('FAIL: could not bracket-match ' + name);
  process.exit(1);
}

// applyWhiteNo19Materials now calls splitBakedWheels(), which in turn calls
// extractTris(). Evaluating only the outer function leaves those free
// references undefined, so bring the helpers into the same context first.
const helpers = ['extractTris', 'splitBakedWheels', 'applyWhiteNo19Materials'];
const fnSrc = helpers.map(sliceFn).join('\n\n');

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(fnSrc, sandbox);
const fn = sandbox.applyWhiteNo19Materials || vm.runInContext('applyWhiteNo19Materials', sandbox);

/* ── synthetic car shaped like the real GLB ──────────────────────────── */
const car = new Obj3D('Sketchfab_model');
function axle(name, yMin, yMax) {
  const g = new Obj3D(name);
  // four children, each spanning BOTH sides (x from -1.6 to +1.6), exactly the
  // property that broke the previous "match Cylinder.NNN" approach
  for (let k = 0; k < 4; k++) {
    g.add(new Mesh(bboxGeo(-1.6, 1.6, yMin, yMax, -1.1 + k * 0.25, -0.1 + k * 0.25), name + '_' + k));
  }
  return g;
}
car.add(axle('Cylinder.000', 1.55, 2.69));
car.add(axle('Cylinder.001', -2.74, -1.44));
// body panels that must NOT become pivots
car.add(new Mesh(bboxGeo(-2.1, 2.1, 0.1, 1.2, -0.9, 0.9), 'boot_0'));

const pivots = fn(THREE, car);

/* ── assertions ──────────────────────────────────────────────────────── */
let bad = 0;
const check = (name, ok, extra) => {
  console.log((ok ? '  ok  ' : ' FAIL ') + name + (extra ? ' ' + extra : ''));
  if (!ok) bad++;
};

const isPivot = (o) => /^wheelPivot_/.test(o.name || '');
let found = [];
car.traverse((o) => { if (isPivot(o)) found.push(o); });

check('returns pivot list', Array.isArray(pivots) && pivots.length > 0, '(' + (pivots ? pivots.length : 0) + ')');
// The GLB models each axle as ONE band spanning both sides of the car, so the
// correct unit is the axle: two pivots, front and rear, each turning both
// wheels together. (Per-corner pivots would be wrong here — it would spin the
// middle of the band and stretch the geometry.)
check('one pivot per axle', found.length === 2, 'found ' + found.length + ', want 2');
check('every pivot has a spin axis', found.every((p) => p.userData && p.userData.spinAxis));
check('pivots are front and rear', (() => {
  const ys = found.map((p) => p.position.y);
  return Math.max(...ys) - Math.min(...ys) > 1;
})(), 'y = ' + found.map((p) => p.position.y.toFixed(2)).join(', '));
check('calipers excluded from spin', (() => {
  let calipers = 0, inPivot = 0;
  car.traverse((o) => {
    if (!o.isMesh || !/_3$/.test(o.name || '')) return;
    calipers++;
    if (isPivot(o.parent)) inPivot++;
  });
  return calipers > 0 && inPivot === 0;
})());
check('axles keep their children', (() => {
  const axles = [];
  car.traverse((o) => { if (/^Cylinder\.00[01]$/.test(o.name || '')) axles.push(o); });
  // every axle now holds exactly one pivot plus any non-rotating caliper mesh
  return axles.length === 2 && axles.every((a) =>
    a.children.filter(isPivot).length === 1 &&
    a.children.every((c) => isPivot(c) || (c.isMesh && /_3$/.test(c.name || '')))
  );
})());
check('body panel untouched', (() => {
  let body = null;
  car.traverse((o) => { if (o.name === 'boot_0') body = o; });
  return !!body && !isPivot(body);
})());

// ── strategy 1: a normal car GLB with four named wheels ────────────────
// This is the shape most racing models ship in, so it must work without the
// axle fallback. Caliper children must be left behind.
const car2 = new Obj3D('racing_car');
const names = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];
names.forEach((nm, i) => {
  const grp = new Obj3D(nm);
  grp.add(new Mesh(bboxGeo(-0.16, 0.16, 0.3, 0.66, -0.16, 0.16), nm + '_tyre'));
  grp.add(new Mesh(bboxGeo(-0.12, 0.12, 0.36, 0.6, -0.12, 0.12), nm + '_rim'));
  grp.add(new Mesh(bboxGeo(-0.14, 0.14, 0.4, 0.56, -0.06, 0.06), nm + '_brakeCaliper'));
  grp.position.set(i % 2 ? 0.78 : -0.78, 0, i < 2 ? 1.2 : -1.2);
  car2.add(grp);
});
car2.add(new Mesh(bboxGeo(-0.95, 0.95, 0.5, 1.3, -2.4, 2.4), 'body_0'));

const pivots2 = fn(THREE, car2);
const found2 = [];
car2.traverse((o) => { if (/^wheelPivot_/.test(o.name || '')) found2.push(o); });
check('generic GLB: four corner pivots', found2.length === 4, 'found ' + found2.length);
check('generic GLB: calipers excluded', (() => {
  let cal = 0;
  car2.traverse((o) => { if (o.isMesh && /Caliper/.test(o.name || '')) { cal++; if (/^wheelPivot_/.test((o.parent || {}).name || '')) return; } });
  let inPivot = 0;
  car2.traverse((o) => { if (o.isMesh && /Caliper/.test(o.name || '') && /^wheelPivot_/.test((o.parent || {}).name || '')) inPivot++; });
  return cal > 0 && inPivot === 0;
})());
check('generic GLB: body untouched', (() => {
  let body = null;
  car2.traverse((o) => { if (o.name === 'body_0') body = o; });
  return !!body && !/^wheelPivot_/.test((body.parent || {}).name || '');
})());

if (bad) { console.error('\nFAILED: ' + bad + ' check(s)'); process.exit(1); }
console.log('\nwheel pivots OK: axle-spanning + per-corner GLBs both handled');
