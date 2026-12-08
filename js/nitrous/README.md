# `js/nitrous/` — split NITROUS garage + highway race

`js/mg-nitrous.js` used to be one ~155 KB file. Writing a file that large through
a web/GitHub tool gets truncated, which is how the garage broke. The runtime now
lives in small parts here and is stitched back together at load time.

## How it runs

```
index.html
  ├─ js/mg-nitrous-props.js      CC0 GLB catalog + cached loader
  ├─ js/mg-nitrous-coin.js       N-DISC coin data URL
  ├─ js/mg-nitrous-hotfix.js     last-resort guards (stale-cache safety)
  └─ js/mg-nitrous-entry.js      fetches p01..p22, joins them, evals ONCE
```

Every part is a fragment of the **same IIFE body**:

* `p01` opens the IIFE (`(() => { ...`) and pulls in the hub.
* `p02` … `p21` are plain statements/declarations inside that closure.
* `p22` closes it (`})();`).

So a part on its own is not valid JavaScript — only the concatenation is. The
entry loader concatenates in order and evaluates the result once, which keeps
closure semantics identical to the old monolith.

If any part fails to fetch, the loader falls back to `js/mg-nitrous.js`, the
generated bundle (see below).

## Parts

| Part | Contents |
|------|----------|
| p01 | routes, audio synth, procedural car helpers |
| p02 | `mount()` entry: sector table, camera presets |
| p03 | viewport HTML (garage, HUD, radio, modals) |
| p04 | DOM lookups, camera preset buttons |
| p05 | track deck state, radio mount, queue render |
| p06 | queue rows, drag + transport, rewards |
| p07 | radio dock drag + saved position |
| p08 | canvas textures, state vars, renderer |
| p09 | livery decals, rival clone, lighting |
| p10 | turntable, props, hero car GLB load |
| p11 | highway geometry, city gates, roadside dressing |
| p12 | race state, VFX, rivals, pause |
| p13 | mode visibility, launch, results, wiring |
| p14 | pointer/keyboard input |
| p15 | resize, road ribbon updates, 2D fallback |
| p16 | frame loop, teardown, controller API |
| p17 | garage architecture: walls, roller shutter, office glazing, ceiling trusses, mezzanine |
| p18 | garage dressing: pit-lane tiles, tyre wall, workbench, drums, jack, planters, back-lot blocks |
| p19 | city tunnels — one real bore per stage (soffit, portals, interior lighting) |
| p20 | per-city skylines + per-stage atmosphere (fog, exposure, key/fill/rim balance) |
| p21 | painted city sky backdrops (procedural horizon, swapped per stage) |
| p22 | track deck audio engine (`<audio>` element, real play/pause/seek) |

## Rules

1. **Never hand-edit `js/mg-nitrous.js`.** It is generated. After changing any
   part run:
   ```bash
   node scripts/build-nitrous-bundle.js
   ```
2. **Keep each part under ~60 KB** so it can be replaced in one small commit.
   `node scripts/check-nitrous-split.js` fails if a part exceeds that.
3. **Don't close/reopen the IIFE** in a part. Keep edits inside the closure.
4. **Bump `?v=`** in `index.html` and `VERSION` in `entry.js` when deploying.

## Checks

```bash
node scripts/check-nitrous-split.js   # concat + syntax + size limits
node scripts/smoke-nitrous.js         # jsdom smoke test (needs jsdom, dev-only)
```

CI runs the first one plus asset/HTML checks on every push touching these paths.

## Assets

Garage and roadside props are CC0 `.glb` files under
[`assets/models/props/`](../../assets/models/props/README.md) — see that README
for per-file credits. Nothing is pulled from `dontoliver.com`; their meshes,
audio and site code stay out of this repo.
