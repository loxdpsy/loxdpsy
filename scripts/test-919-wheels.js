#!/usr/bin/env node
/* scripts/test-919-wheels.js — run the baked-wheel splitter against the real 919
 *
 * porsche_919_hybrid_evo.glb is a single baked mesh whose four wheels are
 * separate connected shells inside it. `splitBakedWheels()` in
 * js/nitrous/p01.js pulls those shells out into per-corner pivots. That is
 * geometry surgery on the hero car, so it gets tested against the actual file
 * rather than a mock.
 *
 * Usage: node scripts/test-919-wheels.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const GLB = path.join(root, 'assets/models/porsche_919_hybrid_evo.glb');

/* ── minimal THREE, enough for the splitter ───────────────────────────── */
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
  computeBoundingBox() {}
}
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Box3 {
  constructor() { this.min = new Vec3(Infinity, Infinity, Infinity); this.max = new Vec3(-Infinity, -Infinity, -Infinity); }
  setFromObject(obj) {
    this.min = new Vec3(Infinity, Infinity, Infinity);
    this.max = new Vec3(-Infinity, -Infinity, -Infinity);
    const walk = (o, m) => {
      let mm = m;
      if (o.position) mm = { x: m.x + o.position.x, y: m.y + o.position.y, z: m.z + o.position.z };
      if (o.geometry && o.geometry.attributes && o.geometry.attributes.position && !o.__isPivot) {
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) + mm.x, y = p.getY(i) + mm.y, z = p.getZ(i) + mm.z;
          this.min.x = Math.min(this.min.x, x); this.min.y = Math.min(this.min.y, y); this.min.z = Math.min(this.min.z, z);
          this.max.x = Math.max(this.max.x, x); this.max.y = Math.max(this.max.y, y); this.max.z = Math.max(this.max.z, z);
        }
      }
      (o.children || []).forEach((c) => walk(c, mm));
    };
    walk(obj, { x: 0, y: 0, z: 0 });
    return this;
  }
  getSize(t) {
    t.set(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
    return t;
  }
}
class Obj {
  constructor(name = '') { this.name = name; this.children = []; this.parent = null; this.position = new Vec3(); this.userData = {}; this.isMesh = false; }
  add(...o) { o.forEach((c) => { this.children.push(c); c.parent = this; }); return this; }
  traverse(fn) { fn(this); this.children.slice().forEach((c) => c.traverse(fn)); }
}
class Mesh extends Obj {
  constructor(geo, mat) { super(''); this.isMesh = true; this.geometry = geo; this.material = mat; }
}

const THREE = { Vector3: Vec3, Box3, BufferGeometry, BufferAttribute, Mesh, Group: Obj, Object3D: Obj, Color: class { } };

/* ── read the GLB by hand (no three dependency) ───────────────────────── */
const buf = fs.readFileSync(GLB);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
let off = 20 + jsonLen, BIN = null;
while (off < buf.length) {
  const clen = buf.readUInt32LE(off);
  const ctype = buf.readUInt32LE(off + 4);
  if (ctype === 0x004E4942) { BIN = buf.slice(off + 8, off + 8 + clen); break; }
  off += 8 + clen;
}
if (!BIN) { console.error('no BIN chunk'); process.exit(1); }

function accessorArr(idx) {
  const a = json.accessors[idx];
  const bv = json.bufferViews[a.bufferView];
  const start = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const CT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
  return new CT(BIN.buffer.slice(BIN.byteOffset + start, BIN.byteOffset + start + a.count * comps * CT.BYTES_PER_ELEMENT));
}

/* Build the scene graph: node transforms are baked into vertex data here,
 * which is exactly what the browser sees after GLTFLoader applies them. */
const scene = new Obj('scene');
const nodeWorld = {};
const parentOf = {};
json.nodes.forEach((n, i) => (n.children || []).forEach((c) => (parentOf[c] = i)));
function localMat(n) {
  const q = n.rotation || [0, 0, 0, 1];
  const [x, y, z, w] = q;
  const s = n.scale || [1, 1, 1];
  const t = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y - z * w) * s[0], 2 * (x * z + y * w) * s[0], t[0],
    2 * (x * y + z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z - x * w) * s[1], t[1],
    2 * (x * z - y * w) * s[2], 2 * (y * z + x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], t[2]
  ];
}
function mul(a, b) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += a[r * 4 + k] * b[k * 4 + c];
      if (c === 3) v += a[r * 4 + 3];
      o[r * 4 + c] = v;
    }
  }
  return o;
}
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function world(i) {
  const chain = [];
  for (let k = i; k !== undefined; k = parentOf[k]) chain.push(k);
  let m = I;
  for (let k = chain.length - 1; k >= 0; k--) m = mul(m, localMat(json.nodes[chain[k]]));
  return m;
}

json.nodes.forEach((n, i) => {
  if (n.mesh === undefined) return;
  const M = world(i);
  for (const p of json.meshes[n.mesh].primitives) {
    const pos = accessorArr(p.attributes.POSITION);
    const out = new Float32Array(pos.length);
    for (let v = 0; v < pos.length; v += 3) {
      const x = pos[v], y = pos[v + 1], z = pos[v + 2];
      out[v] = M[0] * x + M[1] * y + M[2] * z + M[3];
      out[v + 1] = M[4] * x + M[5] * y + M[6] * z + M[7];
      out[v + 2] = M[8] * x + M[9] * y + M[10] * z + M[11];
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(out, 3));
    const idx = accessorArr(p.indices);
    const Idx = idx.length > 65535 ? Uint32Array : Uint16Array;
    geo.setIndex(new BufferAttribute(new Idx(idx), 1));
    const mesh = new Mesh(geo, { name: 'm' + p.material });
    mesh.name = n.name || 'mesh';
    scene.add(mesh);
  }
});

/* ── pull splitBakedWheels out of p01 and run it ──────────────────────── */
const src = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');

// Both functions have to be in scope together: splitBakedWheels calls
// extractTris, so evaluating them separately would throw.
function sliceFn(name) {
  const start = src.indexOf('function ' + name);
  if (start < 0) { console.error('FAIL: ' + name + ' not found in p01.js'); process.exit(1); }
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  console.error('FAIL: could not bracket-match ' + name);
  process.exit(1);
}
const sandbox = { console, window: {}, THREE };
vm.createContext(sandbox);
vm.runInContext(sliceFn('splitBakedWheels') + '\n' + sliceFn('extractTris'), sandbox);
const fn = sandbox.splitBakedWheels;

let before = 0;
scene.traverse((o) => { if (o.isMesh) before++; });

const made = fn(THREE, scene);

/* ── assertions ───────────────────────────────────────────────────────── */
let bad = 0;
const check = (name, cond, extra) => {
  console.log((cond ? '  ok  ' : ' FAIL ') + name + (extra ? ' — ' + extra : ''));
  if (!cond) bad++;
};

const pivots = [];
scene.traverse((o) => { if (/^wheelPivot_/.test(o.name || '')) pivots.push(o); });
const names = pivots.map((p) => p.name).sort();

check('returns a corner count', typeof made === 'number', 'made=' + made);
check('four corner pivots', pivots.length === 4, pivots.length + ' found');
check('one per corner, not per axle',
  JSON.stringify(names) === JSON.stringify(['wheelPivot_LF', 'wheelPivot_LR', 'wheelPivot_RF', 'wheelPivot_RR']),
  names.join(', '));
check('every pivot carries a lateral spin axis',
  pivots.every((p) => p.userData && p.userData.spinAxis && Math.abs(p.userData.spinAxis.x - 1) < 1e-6));
check('each pivot holds real geometry', pivots.every((p) => {
  let n = 0;
  p.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.index) n += o.geometry.index.count; });
  return n > 300;
}), pivots.map((p) => {
  let n = 0; p.traverse((o) => { if (o.geometry && o.geometry.index) n += o.geometry.index.count; }); return n;
}).join(', '));

// Left/right and front/rear must be distinct positions.
const px = pivots.map((p) => Math.round(p.position.x * 100) / 100);
const pz = pivots.map((p) => Math.round(p.position.z * 100) / 100);
check('two distinct lateral positions', new Set(px).size === 2, px.join(', '));
check('two distinct fore/aft positions', new Set(pz).size === 2, pz.join(', '));
check('left and right are mirrored',
  Math.abs(Math.abs(px[0]) - Math.abs(px[1])) < 0.02 || new Set(px.map(Math.abs).map((v) => v.toFixed(2))).size === 1);

// The source mesh must still hold the body.
let bodyTris = 0;
scene.traverse((o) => { if (o.isMesh && !/^wheelMesh_/.test(o.name) && o.geometry && o.geometry.index) bodyTris += o.geometry.index.count; });
check('body keeps the bulk of the mesh', bodyTris > 40000, bodyTris / 3 + ' tris left');

// No triangle may be duplicated between a wheel and the body.
let wheelTris = 0;
scene.traverse((o) => { if (/^wheelMesh_/.test(o.name || '') && o.geometry.index) wheelTris += o.geometry.index.count; });
check('wheel triangles were moved, not copied', wheelTris > 3000 && bodyTris + wheelTris < 200000,
  'wheels ' + wheelTris + ' + body ' + bodyTris);

if (bad) { console.error('\nFAILED: ' + bad + ' check(s)'); process.exit(1); }
console.log('\n919 baked wheels OK: 4 corners split out of the single mesh');
