# Garage & route props — vendored free GLB

Every `.glb` in this folder is a hand-authored **CC0 / MIT** model, committed
locally so the NITROUS garage never depends on a third-party CDN. Nothing here
is copied from `dontoliver.com` (their meshes / audio / site code are
proprietary and are **not** used).

Catalog wiring lives in [`js/mg-nitrous-props.js`](../../js/mg-nitrous-props.js).

## Files and credits

| File | Model | Pack | Author | License |
|------|-------|-------|--------|---------|
| `chair.glb` | `Chair_1` | [Ultimate House Interior Pack](https://quaternius.com/packs/ultimatehomeinterior.html) | Quaternius | CC0-1.0 |
| `table.glb` | `Table_RoundLarge` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `plant.glb` | `Houseplant_2` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `lamp.glb` | `Light_Floor1` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `couch.glb` | `Couch_Large1` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `shelf.glb` | `Shelf_1` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `bookshelf.glb` | `Bookshelf` | Ultimate House Interior Pack | Quaternius | CC0-1.0 |
| `building.glb` | `building-small-a` | [City Kit — Buildings](https://kenney.nl/assets/city-kit-buildings) sample from `KennneyNL/Starter-Kit-City-Builder` | Kenney | CC0-1.0 |
| `trees.glb` | `grass-trees-tall` | City Kit sample (as above) | Kenney | CC0-1.0 |
| `road-straight.glb` | `road-straight` | [City Kit — Roads](https://kenney.nl/assets/city-kit-roads) sample from `KenneyNL/Starter-Kit-City-Builder` | Kenney | CC0-1.0 |
| `pavement.glb` | `pavement` | City Kit sample (as above) | Kenney | CC0-1.0 |
| `building-b.glb` | `building-small-b` | City Kit sample (as above) | Kenney | CC0-1.0 |
| `tree-pine.glb` | `PineTree_2` | [Nature Pack](https://quaternius.com/packs/ultimatenature.html) | Quaternius | CC0-1.0 |
| `tree-common.glb` | `CommonTree_1` | Nature Pack | Quaternius | CC0-1.0 |
| `tree-palm.glb` | `PalmTree_2` | Nature Pack | Quaternius | CC0-1.0 |
| `bush.glb` | `Bush_1` | Nature Pack | Quaternius | CC0-1.0 |
| `building-a.glb` | `building-small-a` | City Kit sample | Kenney | CC0-1.0 |
| `building-c.glb` | `building-small-c` | City Kit sample | Kenney | CC0-1.0 |
| `building-d.glb` | `building-small-d` | City Kit sample | Kenney | CC0-1.0 |
| `ndisc-coin.png` | N-DISC pickup coin | photographed disc, supplied by the shop owner | LOXDPSY | site asset |
| `truck.glb` | `vehicle-truck-red` | [Racing Kit](https://kenney.nl/assets/racing-kit) sample from `KenneyNL/Starter-Kit-Racing` | Kenney | CC0-1.0 |
| `Textures/colormap.png` | palette atlas | City Kit sample | Kenney | CC0-1.0 |
| `Textures/colormap-racing.png` | palette atlas | Racing Kit sample | Kenney | CC0-1.0 |

## Studio kit — built in code, not vendored

There is no CC0 GLB of a DJ deck, laptop, reference monitor or pair of
headphones anywhere reachable (the CC0 interior packs are beds, mugs and
planters), so the studio kit is modelled as real geometry in
[`js/nitrous/p24.js`](../../js/nitrous/p24.js) and
[`js/nitrous/p25.js`](../../js/nitrous/p25.js), with canvas-drawn textures for
the parts that carry the eye (deck waveform, telemetry screen, keyboard legend,
drawer labels, jacket quilting).

| id | file to drop in later | currently |
|----|----------------------|-----------|
| `deck` | `props/djdeck.glb` | two lathed platters, mixer, lit OLED |
| `laptop` | `props/laptop.glb` | open lid, emissive telemetry screen |
| `monitor` | `props/monitor.glb` | panel, VESA column, weighted base |
| `casque` | `props/headphones.glb` | band, cups, foam, coiled lead |
| `desk` | `props/desk.glb` | 1.6 m top on a square-tube frame |
| `drawer` | `props/drawers.glb` | six labelled drawer fronts on castors |
| `crate` | `props/crate.glb` | flight case, lid open, ball corners |
| `jacket` | `props/jacket.glb` | lofted shell hung on a wall hook |

**Upload wins.** p23 tries `<id>.glb` first; if it loads, the procedural builder
is never called. Sizes are metres — author a replacement at true scale and it
drops straight in. Guarded by `scripts/test-studio-props.js` (scale, floor
contact, shadows) and `scripts/test-studio-layout.js` (fits the bay, clear of
the turntable, nothing intersecting).

- Full legal text: [`LICENSE-cc0.txt`](LICENSE-cc0.txt) (CC0-1.0) and
  [`LICENSE-kenney.txt`](LICENSE-kenney.txt) (MIT, as shipped with the Kenney
  starter kits).
- Quaternius and Kenney both release these packs as public domain; attribution
  is optional and given here as a courtesy.
- `js/mg-nitrous-props.js` will fall back to Khronos glTF Sample Models on a
  CDN only if a local file is missing — the local files always win.

## Notes

- Kenney models keep their palette texture (`Textures/colormap*.png`), so the
  two `Textures/` files must stay next to the `.glb` files. `truck.glb` was
  repointed to `Textures/colormap-racing.png` because the Racing Kit ships a
  different palette than the City Kit.
- Hero car: [`../porsche-911.glb`](../porsche-911.glb) — Porsche 911 Carrera 4S
  by Karol Miklas, CC-BY-SA-4.0 (see `../LICENSE-porsche-911.txt`). Not a prop;
  never replace it with a scraped official model.

## Want to add more?

Drop a CC0 `.glb` here (keep it under ~150 KB), add a row to
`__NITROUS_PROP_CATALOG` in `js/mg-nitrous-props.js`, and add a line to the
table above.

Hero car model notes + how to swap it: [`../CAR-MODEL.md`](../CAR-MODEL.md)
