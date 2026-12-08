#!/usr/bin/env node
/* scripts/test-car-orientation.js — which way does the hero car face?
 *
 * This is the regression that was missing. The car shipped pointing backwards
 * ("the car is flipped") because noseFacesPositiveZ() used a cockpit-centroid
 * heuristic that is wrong for a prototype: the 919's cockpit sits AHEAD of
 * centre, so the function concluded the nose was at +Z and p11 turned the car
 * 180 degrees.
 *
 * The measurements below come from the GLBs themselves, not from opinion:
 *
 *   porsche_919_hybrid_evo.glb   nose at -Z
 *     rear wing spans z +1.0..+2.6 at y 0.4..1.08, full 1.87 m width
 *     tail-light materials (.119/.121/.122) at z -2.27..-2.15, y 0.35..0.40
 *     -Z end is 0.51..0.69 m tall, +Z end is 1.08 m tall
 *
 *   porsche-911.glb              nose at +Z
 *     windscreen z +0.22..+0.88, rear window z -0.92..-1.58
 *
 * Decoding Draco here would mean shipping a wasm decoder into node, so the 911
 * is checked from its accessor bounds (which survive compression) and the 919
 * from its full geometry.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

let failures = 0;
const check = (name, cond, detail) => {
  if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
  else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
};

/* ── GLB reading ──────────────────────────────────────────────────────── */
function readGlb(file) {
  const d = fs.readFileSync(file);
  if (d.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB: ' + file);
  let off = 12, json = null, bin = null;
  while (off < d.length) {
    const len = d.readUInt32LE(off), type = d.readUInt32LE(off + 4);
    const body = d.slice(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
    else if (type === 0x004e4942) bin = body;
    off += 8 + len;
  }
  return { json, bin, bytes: d };
}

const TYPES = { 5120: 'Int8Array', 5121: 'Uint8Array', 5122: 'Int16Array', 5123: 'Uint16Array', 5125: 'Uint32Array', 5126: 'Float32Array' };
const COUNTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function accessor(glb, i) {
  const a = glb.json.accessors[i];
  const bv = glb.json.bufferViews[a.bufferView];
  const n = COUNTS[a.type];
  const Arr = global[TYPES[a.componentType]];
  const out = new Arr(a.count * n);
  out.set(new Arr(glb.bin.buffer, glb.bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), a.count * n));
  return out;
}

function isDraco(json) {
  return json.meshes.some((m) => m.primitives.some((p) => p.extensions && p.extensions.KHR_draco_mesh_compression));
}

/* ── the real function, lifted out of p01 ─────────────────────────────── */
const p01 = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');
function sliceFn(name) {
  const at = p01.indexOf('function ' + name);
  if (at < 0) { console.error('FAIL: ' + name + ' not found in p01.js'); process.exit(1); }
  let depth = 0;
  for (let i = p01.indexOf('{', at); i < p01.length; i++) {
    if (p01[i] === '{') depth++;
    else if (p01[i] === '}') { depth--; if (depth === 0) return p01.slice(at, i + 1); }
  }
  throw new Error('unbalanced ' + name);
}
// NOSE_TABLE sits just above the function; take it too.
const tableAt = p01.indexOf('const NOSE_TABLE = {');
const tableSrc = p01.slice(tableAt, p01.indexOf('};', tableAt) + 2);

/* One factory builds a noseFacesPositiveZ whose NOSE_TABLE and PORSCHE_GLB_REL
   we control, so the test can exercise the table and the fallback separately. */
function buildNose(opts) {
  const win = opts.window || {};
  const rel = opts.rel === undefined ? 'assets/models/porsche_919_hybrid_evo.glb' : opts.rel;
  const body = tableSrc + '\n' + sliceFn('noseFacesPositiveZ') + '\nreturn noseFacesPositiveZ;';
  return new Function('window', 'PORSCHE_GLB_REL', 'console', body)(win, rel, console);
}
const nose = buildNose({});
check('lifted noseFacesPositiveZ out of p01', typeof nose === 'function');

/* ── minimal THREE: only Box3 / setFromObject / Vector3 are used ─────── */
function makeThree(tris) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  tris.forEach((t) => t.forEach((p) => {
    for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  }));
  return {
    Box3: class {
      setFromObject() {
        this.min = { x: lo[0], y: lo[1], z: lo[2] };
        this.max = { x: hi[0], y: hi[1], z: hi[2] };
        return this;
      }
      getSize(v) { return v.set(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); }
    },
    Vector3: class {
      constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
      set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
      applyMatrix4() { return this; }
    }
  };
}

/* model stub: a flat list of triangles, the way traverse() would hand them over */
function makeModel(tris) {
  const flat = [];
  tris.forEach((t) => t.forEach((p) => flat.push(p)));
  const pos = {
    count: flat.length,
    getX: (i) => flat[i][0],
    getY: (i) => flat[i][1],
    getZ: (i) => flat[i][2]
  };
  const mesh = { isMesh: true, geometry: { attributes: { position: pos } }, matrixWorld: null };
  return { updateMatrixWorld() {}, traverse: (f) => f(mesh) };
}

/* ── 919: full geometry ───────────────────────────────────────────────── */
const p919 = readGlb(path.join(root, 'assets/models/porsche_919_hybrid_evo.glb'));
check('919 is not Draco-compressed', !isDraco(p919.json));

/* World-space triangles. The model nests a Sketchfab Z-up correction whose two
 * halves cancel, plus a chassis node translated +0.52 m in Y — read the
 * accessors alone and every height comes out 0.52 m short. */
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function nodeMatrix(n) {
  if (n.matrix) return n.matrix.slice();
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  const [x, y, z, w] = q;
  const r = [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    0, 0, 0, 1
  ];
  r[0] *= s[0]; r[1] *= s[0]; r[2] *= s[0];
  r[4] *= s[1]; r[5] *= s[1]; r[6] *= s[1];
  r[8] *= s[2]; r[9] *= s[2]; r[10] *= s[2];
  r[12] = t[0]; r[13] = t[1]; r[14] = t[2];
  return r;
}
const applyM = (m, x, y, z) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14]
];

const tris919 = [];
(function walk919(i, parent) {
  const node = p919.json.nodes[i];
  const m = mul(parent, nodeMatrix(node));
  if (node.mesh !== undefined) {
    p919.json.meshes[node.mesh].primitives.forEach((pr) => {
      if (pr.attributes.POSITION === undefined) return;
      const pos = accessor(p919, pr.attributes.POSITION);
      const idx = pr.indices !== undefined ? accessor(p919, pr.indices) : null;
      const n = idx ? idx.length : pos.length / 3;
      for (let k = 0; k < n; k += 3) {
        const vi = (j) => (idx ? idx[k + j] : k + j) * 3;
        const a = vi(0), b = vi(1), c = vi(2);
        tris919.push([
          applyM(m, pos[a], pos[a + 1], pos[a + 2]),
          applyM(m, pos[b], pos[b + 1], pos[b + 2]),
          applyM(m, pos[c], pos[c + 1], pos[c + 2])
        ]);
      }
    });
  }
  (node.children || []).forEach((c) => walk919(c, m));
})(p919.json.scenes[p919.json.scene || 0].nodes[0], IDENT);

check('919 geometry decoded', tris919.length > 10000, tris919.length + ' triangles in world space');

/* The 919's silhouette: a low nose at one end, the rear wing at the other.
 * The wing is bodywork that is both high (above the wheel arches) and wide
 * (out to the full track). Aerials and wing pylons sit on the centreline, so
 * they are excluded — without that filter the tallest points are the aerials
 * at z ~= 0 and the test measures nothing useful. */
const pts = [];
tris919.forEach((t) => t.forEach((p) => pts.push(p)));
// Explicit loops: spread/Math.max over ~150k coordinates blows the stack.
let zLo = Infinity, zHi = -Infinity, halfW = 0;
for (let i = 0; i < pts.length; i++) {
  const p = pts[i];
  if (p[2] < zLo) zLo = p[2];
  if (p[2] > zHi) zHi = p[2];
  if (Math.abs(p[0]) > halfW) halfW = Math.abs(p[0]);
}

let wingN = 0, wingZ = 0;
for (let i = 0; i < pts.length; i++) {
  const p = pts[i];
  if (p[1] > 0.9 && Math.abs(p[0]) > halfW * 0.55) { wingN++; wingZ += p[2]; }
}
wingZ = wingN ? wingZ / wingN : NaN;
check('919 rear wing is at +Z', wingN > 100 && wingZ > 1.0,
  wingN + ' wide points above 0.9 m, mean z ' + wingZ.toFixed(2));

const band = (zHi - zLo) * 0.25;
let peakLo = -Infinity, peakHi = -Infinity;
for (let i = 0; i < pts.length; i++) {
  const p = pts[i];
  if (p[2] < zLo + band && p[1] > peakLo) peakLo = p[1];
  if (p[2] > zHi - band && p[1] > peakHi) peakHi = p[1];
}
check('919 -Z end is the low nose and +Z end the tall tail', peakLo < peakHi - 0.2,
  '-Z end peaks at ' + peakLo.toFixed(2) + ' m, +Z end at ' + peakHi.toFixed(2) + ' m');

/* Tail-light materials: red/orange, and they live at the back. */
const matNames = p919.json.materials.map((m) => m.name);
const tail = p919.json.materials
  .map((m, i) => ({ m, i }))
  .filter(({ m }) => {
    const c = (m.pbrMetallicRoughness || {}).baseColorFactor || [];
    return c.length >= 3 && ((c[0] > 0.9 && c[1] < 0.2 && c[2] < 0.2) || (c[0] > 0.9 && c[1] > 0.5 && c[2] < 0.1));
  });
check('919 has tail-light materials', tail.length >= 1, tail.map((t) => matNames[t.i]).join(', '));

/* ── the actual assertion ─────────────────────────────────────────────── */
const THREE919 = makeThree(tris919);
const MODEL919 = makeModel(tris919);
const ans919 = nose(THREE919, MODEL919);
check('noseFacesPositiveZ(919) === false', ans919 === false,
  'returns ' + ans919 + ' -> p11 turns the car by ' + (ans919 ? '180' : '0') + ' deg');

/* ── 911: accessor bounds survive Draco ───────────────────────────────── */
const p911 = readGlb(path.join(root, 'assets/models/porsche-911.glb'));
check('911 requires Draco (so the loaders must attach a decoder)', isDraco(p911.json) &&
  (p911.json.extensionsRequired || []).indexOf('KHR_draco_mesh_compression') >= 0,
  (p911.json.extensionsRequired || []).join(', '));

/* World-space bbox of every named node. Draco compresses the vertex data but
 * accessor min/max survive, so these bounds are exact. The node names are the
 * ground truth here: bumper_front / windshield / window_rear say which end is
 * which without any guessing. */
function nodeBounds911() {
  const out = {};
  (function walk(i, parent) {
    const node = p911.json.nodes[i];
    const m = mul(parent, nodeMatrix(node));
    if (node.mesh !== undefined) {
      p911.json.meshes[node.mesh].primitives.forEach((pr) => {
        const a = p911.json.accessors[pr.attributes.POSITION];
        if (!a || !a.min || !a.max) return;
        const g = out[node.name] || (out[node.name] = { zmin: Infinity, zmax: -Infinity, ymin: Infinity, ymax: -Infinity, xmax: 0 });
        for (const cx of [a.min[0], a.max[0]]) {
          for (const cy of [a.min[1], a.max[1]]) {
            for (const cz of [a.min[2], a.max[2]]) {
              const w = applyM(m, cx, cy, cz);
              if (w[2] < g.zmin) g.zmin = w[2];
              if (w[2] > g.zmax) g.zmax = w[2];
              if (w[1] < g.ymin) g.ymin = w[1];
              if (w[1] > g.ymax) g.ymax = w[1];
              if (Math.abs(w[0]) > g.xmax) g.xmax = Math.abs(w[0]);
            }
          }
        }
      });
    }
    (node.children || []).forEach((c) => walk(c, m));
  })(p911.json.scenes[p911.json.scene || 0].nodes[0], IDENT);
  return out;
}
const b911 = nodeBounds911();
const meanZ = (prefix) => {
  const k = Object.keys(b911).filter((n) => n.indexOf(prefix) === 0);
  if (!k.length) return NaN;
  let s = 0;
  k.forEach((n) => { s += (b911[n].zmin + b911[n].zmax) / 2; });
  return s / k.length;
};

const frontZ = meanZ('bumper_front');
const rearGlassZ = meanZ('window_rear');
const windZ = meanZ('windshield');
const frontAxleZ = meanZ('Cylinder.001');
const rearAxleZ = meanZ('Cylinder.000');

check('911 front bumper is at +Z', frontZ > 1.0, 'mean z ' + frontZ.toFixed(2));
check('911 rear window is at -Z', rearGlassZ < -0.5, 'mean z ' + rearGlassZ.toFixed(2));
check('911 windscreen is between them, ahead of centre', windZ > 0 && windZ < frontZ,
  'mean z ' + windZ.toFixed(2));
check('911 front axle is at +Z and rear axle at -Z', frontAxleZ > 0 && rearAxleZ < 0,
  'front ' + frontAxleZ.toFixed(2) + ', rear ' + rearAxleZ.toFixed(2));
check('911 nose therefore points +Z', frontZ > 0 && rearGlassZ < 0);

/* The 911 GLB ships a ground/shadow plane ("Plane", mesh 12) spanning the whole
 * car at y = -0.62. Left in, it renders as a grey rectangle stuck under the car
 * and it also skews the scale and the sit-on-floor offset, which assumes the
 * lowest point is a tyre. p11 strips it; assert the signature the stripper uses
 * is actually present so that filter cannot silently stop matching. */
const groundPlane = b911['Plane_0'];
check('911 contains a flat baked ground plane that must be stripped',
  !!groundPlane && (groundPlane.ymax - groundPlane.ymin) < 0.02 && groundPlane.xmax > 1.2,
  groundPlane ? 'x half-width ' + groundPlane.xmax.toFixed(2) + ', y ' + groundPlane.ymin.toFixed(2) + '..' + groundPlane.ymax.toFixed(2) : 'not found');

/* NOSE_TABLE must disagree for the two cars — that was the original bug. */
const T = new Function(tableSrc + '\nreturn NOSE_TABLE;')();
check('NOSE_TABLE says 919 nose at -Z', T.porsche_919_hybrid_evo === false);
check('NOSE_TABLE says 911 nose at +Z', T['porsche-911'] === true);

/* And the table must actually be consulted for the filename we ship. */
const nose911 = buildNose({ window: { __NITROUS_CAR_GLB: 'assets/models/porsche-911.glb' } });
check('911 filename resolves through the table', nose911(THREE919, MODEL919) === true,
  'returns ' + nose911(THREE919, MODEL919));

/* The fallback heuristic must agree with the table on the 919's own geometry:
 * if the table is ever removed, the silhouette still gets it right. */
const noTable = buildNose({ rel: 'assets/models/unknown.glb' });
const fallbackAns = noTable(THREE919, MODEL919);
check('fallback silhouette heuristic also says -Z for the 919', fallbackAns === false,
  'returns ' + fallbackAns);

console.log(failures ? '\nFAILED: ' + failures : '\ncar orientation OK');
process.exit(failures ? 1 : 0);
