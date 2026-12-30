# Graphics and Animation Compliance Gate

This gate is a release blocker. It is aligned to `REALISM_STANDARD.md`, `strict-game-verifier/SKILL.md`, `character-animation/SKILL.md`, `weapon-skins/SKILL.md`, `world-design/SKILL.md`, and `building-architecture/SKILL.md`.

**Current verdict: FAIL — authored asset runtime integrity is testable, but final art/animation compliance is not achieved.** A model file, passing build, successful deployment, or scripted mesh-detail pass is not visual acceptance.

## Evidence labels

- **PASS** only when the actual in-game asset is used, its provenance/technical budgets are documented, and runtime views/states show it meets the skill.
- **FAIL** when a known skill violation exists (low-baseline or primitive final character, fallback weapon, procedural art presented as authored realism, missing required animation).
- **UNVERIFIED** when source inspection cannot establish runtime appearance, camera/lighting quality, attachment, collision agreement, or visual/performance behavior.

## Family-by-family blocker list

| Family | Current known implementation | Gate status | Required closure evidence |
|---|---|---|---|
| Player/enemy human | Rocketbox low male/female GLBs, around 9–11k triangles; code-built gear fallback; no mapped face/finger joints | FAIL | High-quality licensed full human, distinct male/female silhouettes and team gear/material zones; face, hands/fingers, helmet, jetpack; in-game close/gameplay views |
| Character animation | 46-clip Quaternius UAL retargeted to Rocketbox; generic pistol aim/fire/reload used across classes; crouch reused for prone/crawl; jet uses jump loop | FAIL | Clip inventory per weapon class, authored tactical aim/fire/reload/swap, start/stop, true prone/crawl, jet, hit/death; verified rig retarget, grip, transitions, feet and pose screenshots/video |
| Weapons | Six catalog models (rifle, shotgun, sniper, SMG, launcher, pistol); procedural mesh fallback; skin status is blockout/unverified | FAIL until runtime/model review | Each authored silhouette and materials inspected; true material-set skins; hand/foregrip, ADS, muzzle/tracer, first/third-person, lobby/loot parity; source/license/scale/triangles/textures/LOD |
| Vehicles | Authored plane, rover LODs, utility 4x4; static wheel and exterior-only aircraft caveats | UNVERIFIED / known gaps | Bounds/scale, wheels, seating/cabin, sockets, animation, shadows, boarding/exiting, all cameras and model LOD runtime captures |
| Buildings | Seven authored Mint exteriors plus procedural explorable shells/interiors, furniture and collision | MIXED / UNVERIFIED | Unique authored architecture and complete interiors where needed; exterior/interior paired views, both sides of walls, doors/stairs/roof, collision agreement and capsule walkthrough |
| Terrain and roads | SRTM + authored height shaping, shared textures, OSM data ribbons, code-generated roads/bridges and city masks | MIXED / UNVERIFIED | City/biome-specific authored surface/material layers, close and aerial views, seams, roads/bridges/water contact, texture tiling and quality-preset captures |
| Trees / grass / shrubs | Procedural low-poly instanced forms; no authored species pack/leaf cards; wind and some LOD values are metadata only | FAIL for final realism | Authored licensed species models, PBR bark/leaf atlas, actual wind animation, functional LOD/HLOD, grounded placement, close/mid/far and performance evidence |
| Rocks / geology | Procedural displaced low-poly instances, vertex/normal/roughness noise | FAIL for final hero art | Authored fractured/strata/weathered rock models and materials; close/mid/far, biome placement, collision and shadow captures |
| Water / shore | Procedural circular lake meshes, color bands and static ripple normals | FAIL / UNVERIFIED | Irregular outlines, depth-aware shore transition, animated waves/reflection/refraction appropriate to renderer, rivers/bridges, close and aerial runtime captures |
| Lobby / HUD previews | Runtime model integration and responsive map/mode UI | UNVERIFIED | Same operator and weapons as match; distinct maps/modes/loadouts, operator and weapon preview angles, phone landscape and all viewport captures |
| Props / loot / effects | Mixed authored and code-generated meshes/effects | UNVERIFIED | Catalog/provenance, scale/material inspection, gameplay/close views, no clipping/float, quality preset and runtime load checks |

## Automated runtime regression gate

`tests/e2e/assets-runtime.spec.js` must:
- Launch the game in Chromium and collect uncaught page errors, local model/HDR HTTP errors, and failed asset requests.
- Wait for character, animation bank and all six weapon assets to finish loading.
- Require the character GLB and authored retargeted animation mode to be active.
- Require every catalog weapon to use its authored model and reject silent procedural fallback.
- Save a runtime screenshot as a CI artifact.

This test validates asset loading and integration only. It **does not** certify photorealism, animation quality, hand grip, camera framing, material response, clipping, LOD transitions, or mobile performance.

## Required visual QA matrix before release

Capture and review under actual game lighting plus neutral material lighting:
- Characters: front/back/side/close, gameplay distance, friendly/enemy, male/female, idle/walk/run/sprint/jump/fall/land/crouch/prone/crawl/aim/fire/reload/jet/hit/death, first/third person, each weapon class.
- Weapons: lobby, hand, ADS, muzzle/tracer alignment, fire/reload, ground loot, material skin variants, all camera views.
- Vehicles: all sides, cabin/seat, wheels, boarding/exiting, driver camera, moving/stopped, terrain/building contact.
- Buildings: exterior/interior, both sides of every wall/opening, doorway approach, stairs, roof, representative loot/furniture, collision sweep.
- Environment: each city and biome, ground-level close, standing gameplay, aerial overview, far horizon, waterline, road/bridge transitions, tree/rock/grass LOD transition, all graphics presets.
- Lobby: each map/mode/operator/loadout preview, portrait/full model, phone portrait/landscape and desktop.

Each family must receive a reviewer verdict with screenshot/video references, provenance, exact source/asset paths, scale, material channels, triangle/texture/memory budget, LOD details, and known defects. Every FAIL gets an issue and corrective asset/code work; UNVERIFIED blocks the final “compliant” claim.

## Current work sequence

1. Make asset-load/runtime regression strict and green; diagnose and repair any actual model/animation load failures.
2. Replace the low-baseline character with licensed final-quality human models and a validated rig/animation set.
3. Finish weapon meshes, hand sockets, authored skin sets and per-class animation alignment.
4. Replace the remaining procedural hero environment/architecture/foliage/rock/water assets with authored licensed models/materials; implement real LOD and wind/water animation where the skills require it.
5. Run all gameplay/collision/mode regressions, capture fixed-view runtime evidence on desktop and mobile-quality settings, and review every family.
6. Only then mark the compliance gate complete and deploy the release candidate for user inspection.

Do not check off an item because code or documentation was added; only evidence closes it.
