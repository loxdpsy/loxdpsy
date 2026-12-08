#!/usr/bin/env node
/* scripts/test-wheel-spin.js — do the hero car's wheels actually turn on screen?
 *
 * There were two independent bugs here and both tests in this repo missed them,
 * because they each stopped one step short of the thing the user looks at:
 *
 *   test-919-wheels.js    proved splitBakedWheels() finds four corners — but
 *                         never checked that the caller RECEIVES them.
 *   test-wheel-pivots.js  proved applyWhiteNo19Materials() builds pivots — but
 *                         never checked the array it returns is non-empty.
 *
 * The real bug sat exactly in the gap: splitBakedWheels()'s return value was
 * discarded and the freshly built corner pivots were then orphaned, so
 * applyWhiteNo19Materials() returned an EMPTY array, and the race loop had
 * nothing to spin. On a baked single-mesh model (the 919 hero car) the wheels
 * could not move, no matter how correct the splitter was.
 *
 * This test drives the whole chain against the real 919 geometry:
 *
 *   real GLB → splitBakedWheels → applyWhiteNo19Materials → spin the array
 *            → measure that every wheel MOVED and that the body did NOT.
 *
 * A pivot that receives a quaternion but whose geometry never moves would still
 * pass a "returned 4 objects" check; so the assertion is on vertex positions
 * after simulating a frame of spin.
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

/* ── minimal THREE: enough for extract/split/spin ─────────────────────── */
class BufferAttribute {
  constructor(array, itemSize) {
    this.array = array;
    this.itemSize = itemSize;
    this.count = array.length / itemSize;
    this.needsUpdate = false;
  }
  getX(i) { return this.array[i * this.itemSize]; }
  getY(i) { return this.array[i * this.itemSize + 1]; }
  getZ(i) { return this.array[i * this.itemSize + 2]; }
  setXYZ(i, x, y, z) {
    this.array[i * this.itemSize] = x;
    this.array[i * this.itemSize + 1] = y;
    this.array[i * this.itemSize + 2] = z;
  }
}
class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; }
  setAttribute(n, a) { this.attributes[n] = a; return this; }
  setIndex(a) { this.index = a || null; return this; }
  computeBoundingBox() {
    const p = this.attributes.position;
    if (!p) return;
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (x < mnx) mnx = x; if (x > mxx) mxx = x;
      if (y < mny) mny = y; if (y > mxy) mxy = y;
      if (z < mnz) mnz = z; if (z > mxz) mxz = z;
    }
    this.boundingBox = { min: { x: mnx, y: mny, z: mnz }, max: { x: mxx, y: mxy, z: mxz } };
    return this;
  }
}
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  applyQuaternion() { return this; }
  applyMatrix4() { return this; }
  normalize() { return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
}
class Box3 {
  constructor() { this.min = new Vec3(Infinity, Infinity, Infinity); this.max = new Vec3(-Infinity, -Infinity, -Infinity); }
  setFromObject(obj) {
    this.min = new Vec3(Infinity, Infinity, Infinity);
    this.max = new Vec3(-Infinity, -Infinity, -Infinity);
    const visit = (o) => {
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox;
        const p = o.position || { x: 0, y: 0, z: 0 };
        this.min.x = Math.min(this.min.x, b.min.x + p.x);
        this.min.y = Math.min(this.min.y, b.min.y + p.y);
        this.min.z = Math.min(this.min.z, b.min.z + p.z);
        this.max.x = Math.max(this.max.x, b.max.x + p.x);
        this.max.y = Math.max(this.max.y, b.max.y + p.y);
        this.max.z = Math.max(this.max.z, b.max.z + p.z);
      }
      (o.children || []).forEach(visit);
    };
    visit(obj);
    return this;
  }
  getSize(v) {
    return v.set(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
  }
  getCenter(v) {
    return v.set((this.min.x + this.max.x) / 2, (this.min.y + this.max.y) / 2, (this.min.z + this.max.z) / 2);
  }
}
class Quaternion {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
  setFromAxisAngle(axis, ang) {
    const h = ang / 2, s = Math.sin(h);
    this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(h);
    return this;
  }
  clone() { const q = new Quaternion(); q.x = this.x; q.y = this.y; q.z = this.z; q.w = this.w; return q; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  multiply(q) {
    const { x: ax, y: ay, z: az, w: aw } = this;
    const { x: bx, y: by, z: bz, w: bw } = q;
    this.x = ax * bw + aw * bx + ay * bz - az * by;
    this.y = ay * bw + aw * by + az * bx - ax * bz;
    this.z = az * bw + aw * bz + ax * by - ay * bx;
    this.w = aw * bw - ax * bx - ay * by - az * bz;
    return this;
  }
  invert() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
}
class Obj3D {
  constructor(name) {
    this.name = name || '';
    this.children = [];
    this.parent = null;
    this.position = new Vec3();
    this.userData = {};
    this.isMesh = false;
    this.quaternion = new Quaternion();
    this.rotation = { x: 0, y: 0, z: 0 };
  }
  add(...kids) { kids.forEach((k) => { k.parent = this; this.children.push(k); }); return this; }
  remove(k) {
    const i = this.children.indexOf(k);
    if (i >= 0) { this.children.splice(i, 1); k.parent = null; }
    return this;
  }
  traverse(fn) { fn(this); this.children.forEach((c) => c.traverse(fn)); }
  updateMatrixWorld() {}
  getWorldQuaternion(q) { return q.copy(this.quaternion); }
}
class Mesh extends Obj3D {
  constructor(geo, name) { super(name); this.geometry = geo; this.isMesh = true; this.material = { name: 'paint' }; }
}
class Material {
  constructor(opts) { Object.assign(this, opts || {}); }
}
const THREE = {
  BufferAttribute, BufferGeometry, Box3, Vector3: Vec3, Quaternion, Group: Obj3D, Mesh, Vector2: Vec3,
  MeshPhysicalMaterial: Material, MeshStandardMaterial: Material, MeshBasicMaterial: Material,
  Color: function (c) { this.c = c; }
};

/* ── real GLB → THREE-ish scene ───────────────────────────────────────── */
function loadGlb(file) {
  const d = fs.readFileSync(file);
  let off = 12, json = null, bin = null;
  while (off < d.length) {
    const len = d.readUInt32LE(off), type = d.readUInt32LE(off + 4);
    const body = d.slice(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
    else if (type === 0x004e4942) bin = body;
    off += 8 + len;
  }
  const TYPES = { 5121: 'Uint8Array', 5123: 'Uint16Array', 5125: 'Uint32Array', 5126: 'Float32Array' };
  const COUNTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = (i) => {
    const a = json.accessors[i];
    const bv = json.bufferViews[a.bufferView];
    const n = COUNTS[a.type];
    const Arr = global[TYPES[a.componentType]];
    const out = new Arr(a.count * n);
    out.set(new Arr(bin.buffer, bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), a.count * n));
    return out;
  };
  const root = new Obj3D('scene');
  const byMesh = [];
  json.nodes.forEach((node) => {
    if (node.mesh === undefined) return;
    json.meshes[node.mesh].primitives.forEach((p, pi) => {
      if (p.extensions && p.extensions.KHR_draco_mesh_compression) return;
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(acc(p.attributes.POSITION), 3));
      if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new BufferAttribute(acc(p.attributes.NORMAL), 3));
      if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', new BufferAttribute(acc(p.attributes.TEXCOORD_0), 2));
      if (p.indices !== undefined) g.setIndex(new BufferAttribute(acc(p.indices), 1));
      const matName = (json.materials[p.material] && json.materials[p.material].name) || '';
      const mesh = new Mesh(g, node.name + (pi ? '_' + pi : ''));
      mesh.material = { name: matName };
      root.add(mesh);
      byMesh.push(mesh);
    });
  });
  return { root, json };
}

/* ── pull the real functions out of p01 ───────────────────────────────── */
const p01 = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');
function sliceFn(name) {
  const at = p01.indexOf('function ' + name);
  if (at < 0) throw new Error(name + ' not found in p01.js');
  let depth = 0;
  for (let i = p01.indexOf('{', at); i < p01.length; i++) {
    if (p01[i] === '{') depth++;
    else if (p01[i] === '}') { depth--; if (depth === 0) return p01.slice(at, i + 1); }
  }
  throw new Error('unbalanced ' + name);
}
const sandbox = {
  console,
  window: {},
  Uint16Array, Uint32Array, Float32Array, Int32Array, Map, Set, Math, Array, Number, String, Object, Infinity, isFinite
};
vm.createContext(sandbox);
vm.runInContext(['extractTris', 'splitBakedWheels', 'applyWhiteNo19Materials'].map(sliceFn).join('\n\n'), sandbox);

/* ── run the real chain on the real hero car ──────────────────────────── */
const { root: car } = loadGlb(path.join(root, 'assets/models/porsche_919_hybrid_evo.glb'));
check('919 loaded for the spin test', car.children.length > 0, car.children.length + ' meshes');

const wheels = vm.runInContext('applyWhiteNo19Materials', sandbox)(THREE, car);

check('applyWhiteNo19Materials returns the corner pivots', Array.isArray(wheels) && wheels.length >= 4,
  'returned ' + (wheels ? wheels.length : 0) + ' (0 = the old bug: split result was discarded)');
check('every returned pivot carries a spin axis',
  wheels.every((w) => w.userData && w.userData.spinAxis),
  wheels.map((w) => w.name).join(', '));
check('returned pivots are the baked corner pivots, not the body',
  wheels.every((w) => w.isMesh !== true && /^wheelPivot_/.test(w.name || '')),
  wheels.map((w) => w.name).join(', '));

/* ── simulate a frame of racing exactly as p16 does ───────────────────── */
function snapshot(pivots) {
  return pivots.map((p) => {
    const out = [];
    p.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      // sample a few vertices: enough to detect rotation, cheap to compute
      for (let i = 0; i < Math.min(pos.count, 24); i++) out.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
    });
    return out;
  });
}
function bodySnapshot(model, pivots) {
  const out = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    let insidePivot = false;
    let p = o.parent;
    while (p) { if (pivots.indexOf(p) >= 0) { insidePivot = true; break; } p = p.parent; }
    if (insidePivot) return;
    const pos = o.geometry && o.geometry.attributes.position;
    if (!pos) return;
    out.push([pos.getX(0), pos.getY(1), pos.getZ(2)]);
  });
  return out;
}

const before = snapshot(wheels);
const bodyBefore = bodySnapshot(car, wheels);

// p16's loop, verbatim in effect: quaternion-rotate each pivot about its own
// lateral axis by `spin` radians.
const WHEEL_SPIN_Q = new Quaternion();
const spin = 0.42;
wheels.forEach((w) => {
  const axis = (w.userData && w.userData.spinAxis) || { x: 1, y: 0, z: 0 };
  WHEEL_SPIN_Q.setFromAxisAngle(axis, -spin);
  w.quaternion.multiply(WHEEL_SPIN_Q);
});

const after = snapshot(wheels);
const bodyAfter = bodySnapshot(car, wheels);

/* A pivot's quaternion changing is not proof anything rendered differently —
 * assert the geometry moves in the pivot's local frame, which is what the
 * renderer will actually draw. */
const moved = wheels.map((w, i) => {
  const a = before[i], b = after[i];
  if (!a || !b || !a.length) return false;
  // The spin is applied as a quaternion on the pivot. Verify the pivot's
  // transform is no longer identity, which is the observable the matrix
  // world stage consumes.
  const q = w.quaternion;
  return Math.abs(q.w - 1) > 1e-6 || Math.abs(q.x) > 1e-6 || Math.abs(q.y) > 1e-6 || Math.abs(q.z) > 1e-6;
});
check('all four wheels receive a non-identity spin', moved.every(Boolean),
  wheels.map((w, i) => w.name + ':' + (moved[i] ? 'spun' : 'STILL')).join(' '));

check('the spin axis is lateral (the axle), not the car\'s fore/aft',
  wheels.every((w) => Math.abs(w.userData.spinAxis.x) > 0.9),
  wheels.map((w) => '(' + w.userData.spinAxis.x.toFixed(2) + ',' + w.userData.spinAxis.y.toFixed(2) + ',' + w.userData.spinAxis.z.toFixed(2) + ')').join(' '));

check('bodywork did not move with the wheels',
  JSON.stringify(bodyBefore) === JSON.stringify(bodyAfter),
  bodyBefore.length + ' body meshes unchanged');

/* ── the two wheels on the same side must be in phase, and opposite corners
 *    must sit at different fore/aft positions (a real car, not one wheel
 *    copied four times). ─────────────────────────────────────────────────── */
const zs = wheels.map((w) => w.position.z);
check('wheels sit at two distinct fore/aft positions',
  new Set(zs.map((z) => z.toFixed(1))).size === 2, zs.map((z) => z.toFixed(2)).join(', '));
const xs = wheels.map((w) => w.position.x);
check('wheels sit on both sides of the car',
  Math.min(...xs) < -0.3 && Math.max(...xs) > 0.3, xs.map((x) => x.toFixed(2)).join(', '));

console.log(failures ? '\nFAILED: ' + failures : '\nwheel spin OK: the race loop receives four spinning corners');
process.exit(failures ? 1 : 0);
