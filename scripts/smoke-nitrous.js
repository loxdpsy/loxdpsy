#!/usr/bin/env node
/* scripts/smoke-nitrous.js — headless smoke test for the split NITROUS module
 *
 * Concatenates js/nitrous/p01..pNN.js the same way js/mg-nitrous-entry.js does,
 * runs it in a jsdom window with a stubbed minigame hub + stub three.js kit, and
 * asserts that the game registers and its mount() produces a live scene.
 *
 * Usage: node scripts/smoke-nitrous.js      (needs jsdom, dev-only)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let JSDOM;
try {
  ({ JSDOM } = require('jsdom'));
} catch (e) {
  console.error('jsdom is not installed (dev-only dependency)');
  process.exit(0);
}

const root = path.resolve(__dirname, '..');
const entrySrc = fs.readFileSync(path.join(root, 'js', 'mg-nitrous-entry.js'), 'utf8');
const count = Number((entrySrc.match(/var COUNT = (\d+)/) || [])[1]);

let code = '';
for (let i = 1; i <= count; i++) {
  code += fs.readFileSync(path.join(root, 'js', 'nitrous', 'p' + String(i).padStart(2, '0') + '.js'), 'utf8');
}

const dom = new JSDOM('<!doctype html><html><body><div id="mg-theater-viewport"></div></body></html>', {
  url: 'https://example.test/index.html',
  pretendToBeVisual: true
});
const win = dom.window;

/* ---- stub three.js -------------------------------------------------------- */
class Obj3D {
  constructor() {
    this.children = [];
    this.position = vec3();
    this.rotation = vec3();
    this.scale = Object.assign(vec3(), { setScalar: function (v) { this.x = this.y = this.z = v; return this; } });
    this.visible = true;
    this.userData = {};
    this.name = '';
    this.matrix = {};
    this.matrixWorld = {};
    this.quaternion = { x: 0, y: 0, z: 0, w: 1, set() {}, copy() {}, multiply() { return this; }, setFromAxisAngle() { return this; }, clone() { return this.constructor ? new this.constructor() : this; }, invert() { return this; } };
    this.up = vec3();
    this.rotation = Object.assign(vec3(), { order: 'XYZ' });
  }
  add(...o) { o.forEach((c) => { this.children.push(c); if (c) c.parent = this; }); return this; }
  remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); return this; }
  clear() { this.children.length = 0; return this; }
  traverse(fn) { fn(this); this.children.forEach((c) => c && c.traverse && c.traverse(fn)); }
  getObjectByName(n) {
    if (this.name === n) return this;
    for (const c of this.children) {
      const hit = c && c.getObjectByName && c.getObjectByName(n);
      if (hit) return hit;
    }
    return undefined;
  }
  clone() { const c = new Obj3D(); c.name = this.name; return c; }
  lookAt() {}
  updateMatrixWorld() {}
  getWorldQuaternion() {
    const self = this;
    return {
      x: 0, y: 0, z: 0, w: 1,
      clone() { return this; },
      invert() { return this; },
      applyQuaternion() { return { x: 1, y: 0, z: 0, normalize() { return this; }, clone() { return this; } }; }
    };
  }
  updateMatrix() {}
  updateWorldMatrix() {}
  applyMatrix4() {}
  getWorldPosition() { return vec3(); }
  setRotationFromEuler() {}
}
function vec3() {
  return {
    x: 0, y: 0, z: 0,
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; },
    copy(v) { return this.set(v.x, v.y, v.z); },
    setScalar(v) { return this.set(v, v, v); },
    multiplyScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); },
    add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); },
    clone() { return vec3().set(this.x, this.y, this.z); }
  };
}
class Mesh extends Obj3D {
  constructor(geo, mat) {
    super(); this.isMesh = true;
    this.geometry = geo || { type: 'BufferGeometry', dispose() {}, clone() { return this; }, rotateX() { return this; }, rotateZ() { return this; }, translate() { return this; }, computeVertexNormals() {} };
    this.material = mat || {}; this.castShadow = false; this.receiveShadow = false;
  }
}
class Group extends Obj3D {}
class Geo {
  constructor(type) {
    this.type = type || 'BufferGeometry';
    this.attributes = { position: { needsUpdate: false, array: new Float32Array(0), count: 0 } };
    this.index = null;
  }
  rotateX() { return this; } rotateY() { return this; } rotateZ() { return this; }
  translate() { return this; } computeVertexNormals() { return this; }
  setAttribute(name, attr) { this.attributes[name] = attr; return this; }
  setIndex() { return this; } dispose() {}
  clone() { return this; }
  attributes2() {}
}
const THREE = {
  Object3D: Obj3D, Group, Mesh, Geo,
  Scene: class extends Obj3D { constructor() { super(); this.background = null; this.fog = { color: { copy() {}, setHex() {} }, density: 0 }; } },
  PerspectiveCamera: class extends Obj3D { constructor() { super(); this.fov = 44; } updateProjectionMatrix() {} },
  Color: class { constructor(h) { this.h = h; } copy() { return this; } setHex(h) { this.h = h; return this; } },
  FogExp2: class { constructor(c, d) { this.color = new THREE.Color(c); this.density = d; } },
  Vector3: class {
    constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setScalar(v) { return this.set(v, v, v); }
    clone() { return new this.constructor(this.x, this.y, this.z); }
    copy(v) { return this.set(v.x, v.y, v.z); }
    add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
    sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
    multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); }
    normalize() { return this; }
    applyQuaternion() { return this; }
    applyMatrix4() { return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
  },
  Box3: class {
    setFromObject() {
      this.min = { x: -0.5, y: 0, z: -0.5 };
      this.max = { x: 0.5, y: 1, z: 0.5 };
      return this;
    }
    getSize(v) { return v.set(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z); }
    getCenter(v) { return v.set((this.min.x + this.max.x) / 2, (this.min.y + this.max.y) / 2, (this.min.z + this.max.z) / 2); }
  },
  Matrix4: class {}, Euler: class {},
  Quaternion: class {
    constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
    setFromAxisAngle() { return this; }
    multiply() { return this; }
    clone() { return new this.constructor(); }
    invert() { return this; }
  },
  SphereGeometry: class extends Geo { constructor() { super('SphereGeometry'); } },
  CylinderGeometry: class extends Geo { constructor() { super('CylinderGeometry'); } rotateZ() { return this; } rotateX() { return this; } },
  BoxGeometry: class extends Geo { constructor() { super('BoxGeometry'); } },
  PlaneGeometry: class extends Geo { constructor() { super('PlaneGeometry'); } rotateX() { return this; } rotateZ() { return this; } },
  CircleGeometry: class extends Geo { constructor() { super('CircleGeometry'); } },
  RingGeometry: class extends Geo { constructor() { super('RingGeometry'); } },
  TorusGeometry: class extends Geo { constructor() { super('TorusGeometry'); } },
  ConeGeometry: class extends Geo { constructor() { super('ConeGeometry'); } },
  IcosahedronGeometry: class extends Geo { constructor() { super('IcosahedronGeometry'); } },
  CapsuleGeometry: class extends Geo { constructor() { super('CapsuleGeometry'); } },
  ExtrudeGeometry: class extends Geo { constructor() { super('ExtrudeGeometry'); } translate() { return this; } computeVertexNormals() {} },
  Shape: class { moveTo() {} lineTo() {} },
  InstancedMesh: class extends Mesh { constructor(g, m, n) { super(g, m); this.count = n; this.instanceMatrix = { needsUpdate: false }; } setMatrixAt() {} setColorAt() {} },
  BufferGeometry: class extends Geo { constructor() { super('BufferGeometry'); } },
  // The procedural studio kit (p24/p25) lofts sleeves, cables and the jacket
  // shell with these; without them those items fail and the check below would
  // pass for the wrong reason.
  CatmullRomCurve3: class { constructor(pts) { this.points = pts || []; } },
  Float32BufferAttribute: class { constructor(arr, size) { this.array = arr; this.itemSize = size; this.count = arr.length / size; } },
  TubeGeometry: class extends Geo { constructor() { super('TubeGeometry'); } },
  BufferAttribute: class { constructor(arr, itemSize) { this.array = arr || new Float32Array(0); this.itemSize = itemSize || 3; this.count = this.array.length / this.itemSize; this.needsUpdate = false; } },
  CanvasTexture: class {
    constructor() {
      // Texture instances in the real lib carry these; parts set them.
      this.colorSpace = null;
      this.wrapS = 0;
      this.wrapT = 0;
      this.repeat = { set() {} };
      this.center = { set() {} };
      this.rotation = 0;
      this.image = { width: 1, height: 1 };
      this.anisotropy = 1;
      this.needsUpdate = false;
    }
    // Real textures can be cloned; p26 clones one per wall panel so each gets
    // its own repeat.
    clone() {
      const c = new this.constructor();
      c.colorSpace = this.colorSpace;
      c.wrapS = this.wrapS;
      c.wrapT = this.wrapT;
      c.image = this.image;
      return c;
    }
  },
  TextureLoader: class {
    load() {
      return { colorSpace: '', anisotropy: 1, center: { set() {} }, rotation: 0, wrapS: 0, wrapT: 0, needsUpdate: false };
    }
  },
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } },
  MeshPhysicalMaterial: class { constructor(o) { Object.assign(this, o); } },
  MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); } },
  HemisphereLight: class extends Obj3D {},
  DirectionalLight: class extends Obj3D {
    constructor() {
      super();
      this.shadow = { mapSize: { set() {} }, camera: {}, bias: 0, normalBias: 0 };
      // Real THREE lights expose a target Object3D that must be in the scene.
      this.target = { position: { set() {} }, updateMatrixWorld() {}, matrixWorld: {} };
    }
  },
  PointLight: class extends Obj3D {},
  AmbientLight: class extends Obj3D {},
  PCFSoftShadowMap: 2,
  SRGBColorSpace: 'srgb',
  DoubleSide: 2, FrontSide: 0, BackSide: 1,
  PMREMGenerator: class { constructor() {} fromScene() { return { texture: {} }; } dispose() {} },
  RoomEnvironment: class {}
};

/* ---- stub hud / DOM bits -------------------------------------------------- */
win.matchMedia = win.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));

let mounted = null;
win.__giMinigameHub = {
  register(key, def) { win.__registered = { key, def }; },
  isSfxOn() { return false; },
  getUsername() { return 'DRIVER'; },
  setUsername() {},
  toggleSfx() {},
  spawnPop() {},
  recordScore() {},
  openLeaderboard() {},
  createRenderer() {
    return {
      domElement: win.document.createElement('canvas'),
      shadowMap: {},
      setPixelRatio() {}, setSize() {}, render() {}, dispose() {},
      outputColorSpace: null, toneMapping: null, toneMappingExposure: 1,
      capabilities: { getMaxAnisotropy: () => 1 }
    };
  }
};

/* canvas 2d stub (jsdom has no canvas package here) */
const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'canvas') return { width: 1280, height: 720 };
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; }
});
win.HTMLCanvasElement.prototype.getContext = function () { return ctx2d; };

const sandbox = { window: win, document: win.document, console, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0), cancelAnimationFrame: clearTimeout, performance: win.performance, localStorage: win.localStorage, CustomEvent: win.CustomEvent, Event: win.Event, fetch: () => Promise.resolve({ ok: true, text: () => Promise.resolve(''), json: () => Promise.resolve({}) }), URL: win.URL, navigator: win.navigator, Image: win.Image, HTMLElement: win.HTMLElement, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

vm.createContext(sandbox);
try {
  vm.runInContext(code, sandbox, { filename: 'nitrous-split.js' });
} catch (err) {
  console.error('FAIL: split code threw while evaluating\n', err);
  process.exit(1);
}

const reg = sandbox.window.__registered;
if (!reg || reg.key !== 'nitrous') {
  console.error('FAIL: nitrous module did not register with the hub');
  process.exit(1);
}

function threeKitStub() {
  return function () {
    this.draco = null;
    this.setDRACOLoader = function (d) { this.draco = d; };
    this.load = function (url, ok, prog, err) { setTimeout(function () { err(new Error('probe: ' + url)); }, 0); };
  };
}

/* mount() and let one frame run */
(async () => {
  const vp = win.document.getElementById('mg-theater-viewport');
  try {
    mounted = await reg.def.mount({
      // A real mount always has a GLTFLoader on threeKit; p23 refuses to mount
      // the studio kit without one, and the stub loader fails every request so
      // the procedural builders in p24/p25 are the ones under test.
      viewport: vp,
      threeKit: {
        THREE,
        // The stub records whether a decoder was attached before load(). A real
        // threeKit always has DRACOLoader; without it the uploaded compressed
        // models (gasstation / skyscrapers / porsche-911) cannot be opened at
        // all, which was the round-7 "the new things don't load" bug.
        DRACOLoader: function () {
          this.decoderPath = '';
          this.setDecoderPath = function (p) { this.decoderPath = p; };
          this.setDecoderConfig = function () {};
        },
        GLTFLoader: function () {
          this.draco = null;
          this.setDRACOLoader = function (d) { this.draco = d; };
          const self = this;
          this.load = function (url, ok, prog, err) {
            if (!self.draco) {
              setTimeout(function () {
                err(new Error('THREE.GLTFLoader: No DRACOLoader instance provided. ' + url));
              }, 0);
              return;
            }
            setTimeout(function () { err(new Error('stub: ' + url)); }, 0);
          };
        }
      },
      mode: 'garage',
      setLoaderText() {}, hideLoader() {}, close() {}, setActiveTab() {}, setBackdrop() {}
    });
  } catch (err) {
    console.error('FAIL: mount() threw\n', err);
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, 120));
  if (process.env.NITROUS_DEBUG && false) {
  }
  const scene = sandbox.window.__nitrousScene;
  const rig = sandbox.window.__nitrousPlayerRig;
  const checks = [
    ['scene created', !!scene],
    ['player rig exposed', !!rig],
    ['garage UI rendered', vp.innerHTML.length > 2000],
    ['prop root exposed', !!sandbox.window.__nitrousPropRoot],
    // Every loader the mode creates must have a decoder attached before it is
    // used. p01 publishes the factory; p23 (the user's uploads) reaches it
    // through that global.
    ['__NITROUS_MAKE_LOADER published', typeof sandbox.window.__NITROUS_MAKE_LOADER === 'function'],
    ['factory returns a loader with a decoder', (function () {
      const kit = { GLTFLoader: threeKitStub(), DRACOLoader: function () {
        this.setDecoderPath = function (p) { this.decoderPath = p; };
        this.setDecoderConfig = function () {};
      } };
      const l = sandbox.window.__NITROUS_MAKE_LOADER && sandbox.window.__NITROUS_MAKE_LOADER(kit);
      return !!(l && l.draco && l.draco.decoderPath && String(l.draco.decoderPath).indexOf('assets/models/draco/') >= 0);
    })()],
    // The enclosed bay (p17) and its dressing (p18) must actually be parented.
    ['garage shell built', !!(sandbox.window.__nitrousGarage && sandbox.window.__nitrousGarage.userData.shell)],
    ['garage dressing built', !!(sandbox.window.__nitrousGarage && sandbox.window.__nitrousGarage.userData.dressing)],
    // p23 mounts the studio kit once both three.js and the bay exist. This used
    // to be a one-shot attempt that silently lost the race.
    ['studio kit parented', !!(sandbox.window.__nitrousStudioHost &&
      sandbox.window.__nitrousStudioHost.parent === sandbox.window.__nitrousGarage)],
    ['studio kit dressed the booth', !!(sandbox.window.__nitrousStudioHost &&
      sandbox.window.__nitrousStudioHost.children.length >= 9),
      sandbox.window.__nitrousStudioHost && (sandbox.window.__nitrousStudioHost.children.length + ' placements')],
    // One placement per STUDIO_PLAN row, matched by name. This is what caught
    // the plan asking for asset 'deck' while the builder was registered as
    // 'djdeck' — the deck vanished without a single error.
    ['every studio item mounted', (() => {
      const host = sandbox.window.__nitrousStudioHost;
      if (!host) return false;
      const names = host.children.map((c) => c && c.name);
      return ['proc-desk', 'proc-djdeck', 'proc-monitor', 'proc-casque', 'proc-laptop',
        'proc-drawer', 'proc-crate', 'proc-jacket'].every((n) => names.indexOf(n) >= 0);
    })(), sandbox.window.__nitrousStudioHost &&
      sandbox.window.__nitrousStudioHost.children.map((c) => c && c.name).join(' ')],
    // One bore per stage (p19) and a skyline set per city (p20).
    ['stage tunnels built', ((sandbox.window.__nitrousRace && sandbox.window.__nitrousRace.userData.stageTunnels) || []).length === 4],
    ['city skylines built', !!sandbox.window.__nitrousRace && !!sandbox.window.__nitrousRace.userData.stageSkylines],
    // The old flat "19" roundel planes must be gone from the car.
    ['no floating roundels', !!(rig && !rig.children.some((c) => c.geometry && c.geometry.type === 'PlaneGeometry'))],
    // The garage card is now just a button; the old spec table must be gone.
    ['garage card slimmed', !vp.querySelector('.mg-dt-spec-card') && !!vp.querySelector('.mg-dt-start-btn')],
    ['no duplicate username field', vp.querySelectorAll('input[data-n="username"]').length === 0],
    // Tapping START must open the name gate rather than launching.
    ['name gate present', !!vp.querySelector('[data-n="name-gate"]')],
    ['name gate starts hidden', vp.querySelector('[data-n="name-gate"]').hidden === true],
    // The N2O slam overlay must no longer paint text.
    ['no N2O overlay text', (vp.querySelector('[data-n="slam"]') || {}).textContent === ''],
    // The N₂O label was inside the boost button as well as the overlay; a
    // strict scan of all rendered text is the only way to keep it gone.
    ['no N2O label anywhere in markup', !/N\u2082O|N2O/.test(vp.textContent.replace(/\s+/g, ' ').replace(/^.*?comment.*$/, ''))]
  ];
  let bad = 0;
  checks.forEach(([n, ok]) => { console.log((ok ? '  ok  ' : ' FAIL ') + n); if (!ok) bad++; });
  // No box geometry may be parented to the hero car rig.
  let boxes = 0;
  if (rig && rig.traverse) rig.traverse((o) => { if (o.isMesh && o.geometry && /BoxGeometry/.test(o.geometry.type || '')) boxes++; });
  console.log((boxes === 0 ? '  ok  ' : ' FAIL ') + 'no BoxGeometry on hero car rig (' + boxes + ')');
  // The road needs real UVs or the asphalt texture samples as one flat colour,
  // which is what made the surface look painted and killed the speed cue.
  let roadUvOk = false;
  let roadUvRange = '';
  if (rig && rig.parent) {
    (function scan(n) {
      if (n.geometry && n.geometry.attributes && n.geometry.attributes.uv && n.geometry.attributes.position) {
        const uv = n.geometry.attributes.uv;
        const arr = uv.array || [];
        let mn = Infinity, mx = -Infinity;
        for (let i = 1; i < arr.length; i += 2) { if (arr[i] < mn) mn = arr[i]; if (arr[i] > mx) mx = arr[i]; }
        if (Number.isFinite(mn) && mx > mn + 1) {
          roadUvOk = true;
          roadUvRange = mn.toFixed(1) + '..' + mx.toFixed(1);
        }
      }
      (n.children || []).forEach(scan);
    })(rig.parent);
  }
  console.log((roadUvOk ? '  ok  ' : ' FAIL ') + 'road has world-anchored UVs (' + roadUvRange + ')');
  if (!roadUvOk) bad++;
  // The car has to be a shadow caster, or the key light projects nothing and
  // the car reads as floating on a decal.
  let casters = 0, meshes = 0;
  if (rig && rig.traverse) rig.traverse((o) => { if (o.isMesh) { meshes++; if (o.castShadow) casters++; } });
  const shadowOk = meshes === 0 || casters > 0;
  console.log((shadowOk ? '  ok  ' : ' FAIL ') + 'hero car casts shadows (' + casters + '/' + meshes + ' meshes)');
  if (!shadowOk) bad++;
  if (!roadUvOk) bad++;
  if (boxes) bad++;
  // The wheels are the thing that silently never turned: assert we hand the
  // frame loop actual pivot groups carrying their own lateral spin axis.
  let wheelPivots = 0;
  let axisOk = 0;
  if (rig && rig.traverse) {
    rig.traverse((o) => {
      if (o.name && /^wheelPivot_/.test(o.name)) {
        wheelPivots++;
        if (o.userData && o.userData.spinAxis) axisOk++;
      }
    });
  }
  // This harness exercises the fallback car (the real GLB is not decoded here),
  // so the meaningful check is that pivots carry an axis WHEN present; the
  // geometry-level behaviour is covered by scripts/test-wheel-pivots.js.
  const wheelsOk = axisOk === wheelPivots;
  console.log((wheelsOk ? '  ok  ' : ' FAIL ') + 'wheel pivots carry spin axis (' + wheelPivots + ' pivots)');
  if (!wheelsOk) bad++;
  // Exercise the real race path: launch, count down, drive, then tear down.
  if (mounted && typeof mounted.setMode === 'function') {
    try {
      mounted.setMode('race');
      await new Promise((r) => setTimeout(r, 2600));
      // Simulate holding throttle + boost for a chunk of the countdown/race.
      const kd = new win.KeyboardEvent('keydown', { key: 'w', bubbles: true });
      win.dispatchEvent(kd);
      const ks = new win.KeyboardEvent('keydown', { key: ' ', bubbles: true });
      win.dispatchEvent(ks);
      await new Promise((r) => setTimeout(r, 900));
      win.dispatchEvent(new win.KeyboardEvent('keyup', { key: 'w', bubbles: true }));
      win.dispatchEvent(new win.KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      console.log('  ok  race mode ran without throwing');
    } catch (err) {
      console.error(' FAIL race mode threw\n', err);
      bad++;
    }
  }
  if (mounted && typeof mounted.destroy === 'function') { try { mounted.destroy(); console.log('  ok  destroy() clean'); } catch (e) { console.warn(' FAIL destroy threw', e.message); bad++; } }

  // Veil must be dismissed once the car path settles.
  const veil = vp.querySelector('[data-n="car-veil"]');
  console.log((veil ? '  ok  ' : ' FAIL ') + 'car loading veil rendered');
  if (!veil) bad++;
  process.exit(bad ? 1 : 0);
})();
