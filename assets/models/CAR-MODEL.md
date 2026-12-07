# Hero car model — how to swap it

The car is the single most visible asset in this mode, and the one currently
vendored is **not** a racing car.

## What is in the repo now

| | |
|---|---|
| file | `porsche-911.glb` |
| title | "(FREE) Porsche 911 Carrera 4S" |
| author | Karol Miklas — <https://sketchfab.com/karolmiklas> |
| source | <https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf> |
| licence | **CC-BY-SA-4.0** — credit required, derivatives must stay CC-BY-SA |
| body | **road-going Carrera 4S** coupé, not a GT3 / RSR / Cup car |
| wheels | two axle-spanning meshes (`Cylinder.000`, `Cylinder.001`), *not* four corner nodes |
| size | ~1.5 MB |

It is a genuinely good model — PBR paint, glass, brake discs, a number plate —
but it is a *street* 911. That is why it does not read as a race car no matter
how the materials are tuned.

## The car that actually ships

| | |
|---|---|
| file | `porsche_919_hybrid_evo.glb` (3.37 MB) |
| title | "Porsche 919 Hybrid Evo" |
| author | Amerbiy — <https://sketchfab.com/amerbi202> |
| licence | **CC-BY-4.0** — credit required |
| body | closed-cockpit LMP1 prototype, No. 19 livery |
| wheels | nested shells per corner (tyre Ø 0.70, rim Ø 0.54, hub Ø 0.31) at x ±0.79, z +1.51 / −1.40 |
| size | 11 mesh nodes, 51 385 triangles, bbox 1.92 × 1.39 × 5.00 m, y-min 0 |
| faces | nose at **+Z** (verified: tail/rain lights at z −2.2), so the loader applies a half-turn |

`PORSCHE_GLB_REL` defaults to this file. `window.__NITROUS_CAR_GLB` still
overrides it, and `PROTOTYPE_CAR` is now derived from the filename (any path
matching `/919/i` is treated as the prototype), so swapping models no longer
needs a second flag.

Its wheels are baked into one mesh, so `splitBakedWheels()` in
`js/nitrous/p01.js` carves out four `wheelPivot_*` groups before the axle-width
heuristic runs; `scripts/test-919-wheels.js` guards it. `porsche-911.glb` stays
in the repo as the spare car and as the regression fixture for the four-corner
splitter.

---

## What car the campaign actually uses

Sourced from the NITROUS rollout press (Dec 2026):

- The album artwork, the physical covers and the rollout are built around the
  **No. 19 Porsche 919 Hybrid** — the LMP1 prototype that won the 24 Hours of
  Le Mans outright in 2015 (Hülkenberg / Tandy / Bamber, 395 laps).
- The brief's own line, "Engineered on the Road", comes from the short film
  shot inside the Porsche Museum in Stuttgart-Zuffenhausen.
- For the tour he built **Don's Garage**, a 60x40 ft installation whose centre
  piece is a full-scale **Porsche 911 Dakar** replica.
- On stage at the NY listening event a white Porsche sat centre-stage.

So there are two candidate hero cars, and they are very different to model:

| car | class | fits this scene? |
|---|---|---|
| **919 Hybrid** (No. 19) | closed-cockpit LMP1 prototype | matching the artwork; low, wide, no rear window, big rear wing |
| **911 Dakar** | lifted, rally-spec 911 | matching Don's Garage set piece |
| 911 Carrera 4S *(current)* | road coupé | the model in the repo today |

Set `window.__NITROUS_PROTOTYPE = true` before the mode boots when the 919 is
dropped in — that switches the garage copy from "PORSCHE 911 / white endurance
livery" to "PORSCHE 919 HYBRID / Le Mans LMP1".

## Swapping in a racing 911

1. Get a model whose licence allows redistribution. CC0 / CC-BY / MIT only.
   Good sources: Poly Pizza, Kenney, Quaternius, Sketchfab (filter by licence),
   or your own export.
2. Drop the `.glb` into `assets/models/`.
3. Either point `PORSCHE_GLB_REL` in `js/nitrous/p01.js` at it, or set
   `window.__NITROUS_CAR_GLB` before the mode boots.
4. Add a row here plus the licence text next to the file. Credit is not
   optional for CC-BY assets, and this repo already carries a credits block in
   the UI.
5. Nothing else needs changing — see below.

## What the loader already handles

- **Nose direction.** The model is normalised by its bounding box and turned to
  face the race direction, whatever axis it was authored on.
- **Wheel rotation, both layouts.** Either four corner nodes named with
  `wheel` / `rim` / `tyre` / `tire`, or axle-spanning meshes named
  `axle` / `Cylinder.N`. Caliper meshes are detected and deliberately left
  still. Covered by `node scripts/test-wheel-pivots.js`.
- **Scale.** Normalised to a 4.45 m wheelbase-independent length.
- **Materials.** Paint / glass / rim / caliper are re-assigned by material name,
  so a new model keeps its own detailing and only the livery is overridden.

If a new model uses names the loader does not recognise, add the pattern to
`WHEEL_WORD` / `AXLE_WORD` / `CALIPER` in `applyWhiteNo19Materials()` in
`js/nitrous/p01.js` and extend the unit test.
