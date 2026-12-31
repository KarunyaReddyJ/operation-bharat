# Issue #14 — Requirement-Derived Test Coverage and Adequacy Plan

Status: **test plan / coverage design; not a claim that implementation or tests pass**. Derived from Issue #14 and the repository's world/entity specification, source asset catalog, and gameplay QA matrix. Unknown design intent remains TBD and cannot be silently passed.

## Acceptance philosophy

A requirement is accepted only when traceability identifies: stable requirement ID/source; observable expected result and measurable oracle; test level and case IDs; normal/boundary/invalid/interruption-recovery cases as applicable; negative/mutation check proving a representative regression makes the test fail; evidence artifact; and result PASS / FAIL / BLOCKED / NOT TESTED / MANUAL REVIEW with commit, browser/device, seed and timestamp.

Build success, model parsing, asset HTTP success, nonblank canvas, simulation-only run, or test existence alone is not acceptance.

## Test layer responsibilities

### Unit — deterministic, isolated, fast
Pure math, catalog validation, input mapping, state selection/transitions, damage/ammo/cadence, collision predicates, terrain sampling and deterministic plan logic. No renderer, live network, or remote asset dependency. Table-driven state/input combinations and property-style invariants/boundaries where practical. Assert exact outcomes or bounded behavior—not merely “finite” or “does not throw” unless that is the actual contract.

### Integration — real collaborating modules, controlled fixtures
- Terrain + surface query + actor movement/physics.
- Building geometry + doors/stairs/loot anchors + colliders.
- Actor rig + animation clip mapping + weapon sockets.
- Asset catalog + loader + cache/in-flight dedupe + fallback + diagnostics.
- Weapon fire/reload/pickup + inventory + HUD.
- Vehicle entry/drive/collision/exit + camera/input/player restoration.
- Match launch/respawn/relaunch + map spawn/cleanup.
- Water classification + movement/swim/shore exit + health/camera.
Assert system state and relevant geometry/collider/diagnostic outputs. Mock remote failures deliberately; do not mock away the integration being tested.

### Browser E2E functional
Launch actual supported modes/maps; use actual keyboard/mouse/touch; complete user-visible flows. Assert gameplay state, position/heading/health/ammo/occupancy/animation/interaction, UI reflection and cleanup. Include repeated launches, invalid actions, interruptions and recovery. Collect Playwright trace, screenshot/video when rendered, diagnostics, console and failed requests.

### Rendered visual acceptance
Normal renderer (not `noRender=1`) at fixed seed/map/time/quality/camera/player state. Capture close, gameplay and overview distances for representative assets and map archetypes. Check silhouette, pose, ground contact, material distinction, biome identity, visible/collider alignment, readability and fallback status. Image diffs are regression alarms, not sole proof of realism; subjective quality requires named human review and evidence. Canvas existence/nonblank capture is only smoke.

### Device/performance acceptance
Desktop Chromium baseline; mobile viewport/touch; portrait/landscape; resize; WebGL/WebGPU fallback where supported. Measure FPS/frame-time distribution, memory, load time, asset/network volume and responsiveness in named scenes/settings. Budgets TBD until owner specifies target device tier, FPS, memory and download limits; do not invent thresholds.

## Coverage domains and minimum case families

### WORLD / MAP / DISTRICT
Every declared map launches and resolves intended plan; district IDs/tags valid; routes, bridges, landmarks and placements are within intended bounds. Deterministic seed repeats equivalent plan/surface results; variation only where intended. Missing optional OSM/DEM/hydrology input triggers documented fallback and valid playable world. Negative: unknown map/district/tag, malformed coordinate, unsafe spawn, overlapping placement.

### TERRAIN / BIOME / HYDROLOGY
Height/surface queries finite and deterministic at interior, boundary, ridge, river, lake, shoreline and out-of-bounds. Region tags map to approved material/archetype; shared color-mask must not be mistaken for unique biome textures. Dry ground, grassland/cultivated plain, scrub, rocky ridge, urban and river/lake margin have distinct semantic material/vegetation signatures. Ground mesh, sampled height, collision, actor feet and props agree within approved tolerance. Test shore/deep classification, water entry, swim, jump/jet, exit/recovery, camera/animation/health and vehicle rules. Visual captures at player/map scale; biome identity cannot pass by green tint alone. Negative: invisible water wall, abrupt seam, floating actor, incorrect region/material.

### BUILDINGS / DOORS / STAIRS / COVER / LOOT
Catalog schema, dimensions, family/style, asset/procedural status, colliders and anchors valid. Functional doors open/close, range checks, collision changes, repeated interaction, interruption; decorative doors reject interaction. Stairs/roof/interior access contract declared; reachability/collision match geometry. Loot anchors reachable/grounded/unique; pickup updates inventory/HUD and cannot duplicate. Cover LOS and collision agree. Negative: floating/sunken items, unreachable loot, duplicate pickup, collider mismatch, stuck door.

### ACTOR / RIG / ANIMATION / CAMERA
Validate asset/rig required bones/sockets, scale, bounds and fallback status. State-to-clip mapping for idle/walk/run/sprint/jump/fall/land/crouch/prone/aim/fire/reload/swim/jetpack/death/vehicle; precedence/transitions. Rendered pose matches state: upright walk doesn't crawl; stationary actor doesn't foot-slide; jump/land tracks vertical motion; legs/feet visible at acceptance camera; weapon attached. Missing clip/incompatible rig/retarget failure has explicit diagnostic and recovery. Negative: bind pose, missing limbs, inverted orientation, detached weapon, stale animation.

### WEAPON / PROJECTILE / COMBAT / PICKUP
Every catalog weapon has valid stats/path/type and fallback status. Fire cadence, ammo decrement, reload, empty-mag, interruption, switch, ADS, spread/damage and target invalidation boundaries. Integration: model/socket/pose, projectile/impact, health, pickup/drop/inventory/HUD. Negative: forbidden fire during reload, ammo underflow, duplicate pickup, damage invalid/dead target, stale weapon after switch.

### VEHICLE / CONTROL / PHYSICS
Each class has valid model/fallback, dimensions, wheel/contact, speed and drive metadata. Keyboard/touch parity; right/left signed yaw, forward/reverse, accelerate/brake, no-input stability, speed cap and turn-at-speed. Entry range/side/eligibility, occupied rejection, control transfer, camera/HUD/visibility. Collision with terrain, obstacles, other vehicles and water; penetration/tunneling bounds. Exit clearance/player position and control/camera restoration; invalid/dead/moving/blocked exit rejects or recovers by design. Negative: reversed steering, exit inside solid, player hidden/locked, overlapping spawn, wheel/body grounding mismatch.

### INPUT / HUD / MOBILE
Keyboard, mouse, touch, virtual controls and UI map to expected commands; diagonal normalization/conflicting inputs defined. HUD health/ammo/weapon/interaction/vehicle/jetpack/match state equals game state, updates promptly and clears stale values. Mobile portrait/landscape, safe viewport, touch targets, simultaneous move+aim/fire, sprint/jump, resize/orientation. Negative: stuck input after blur/modal/vehicle/death, unreachable controls, stale HUD, duplicate touch action.

### MATCH LIFECYCLE / BOTS / MODES
Each supported mode launch/spawn/drop/land, bots where promised, combat/death/respawn, victory/defeat/end/restart. Transitions clear prior actors, timers, inputs, projectiles, occupancy, overlays and diagnostics as specified. Repeated launch/return/relaunch must not accumulate stale state/entities/listeners. Unsupported/incomplete features report NOT IMPLEMENTED/BLOCKED; don't pass via mocked state.

### ASSETS / LOADING / CACHE / QUALITY
Reconcile runtime paths to catalog, committed asset, remote URL/version, license/source, fallback and visual QA. Test remote success, timeout, 404, corrupt GLB, missing texture, local fallback, no fallback, cache hit, concurrent duplicate request and retry. Assert instantiated source/status—not only request success. Verify fallback visibly and diagnostically differs from final. Quality changes intended LOD/material/foliage workload without stale scene objects. Negative: silent fallback mislabeled final, unresolved URL, unknown license, duplicate load, missing material.

### RENDERER / AUDIO / ACCESSIBILITY / PERFORMANCE
WebGPU/WebGL selection/fallback, context failure, resize/lost context and recovery. Lighting/shadow/material, camera framing, clipping/culling on representative captures. Audio events for defined states, mute/disable and no duplicate/leaked nodes. Reduced quality/low-end path, orientation, readability and input accessibility as specified. Performance scenarios fixed seed/entity count/map/quality/device/browser/cache; report median and p95 frame time, FPS, memory, startup and asset transfer. Budgets TBD pending owner decision; measurements are not PASS without thresholds.

## Interaction graph coverage template
For every edge record source state, trigger, guard, action, target state, side effects, invariant, failure mode and recovery. Test every valid edge; every invalid guard; each side effect/invariant; interruption of long-running actions; retry/repeated trigger; cleanup/re-entry; representative pairwise interactions: actor+terrain/water/door/loot/weapon/vehicle; vehicle+terrain/obstacle; HUD+important state.

## Test adequacy / translation verification
A row isn't complete because a test filename is listed. Reviewer confirms:
- Assertion names expected outcome and reads a relevant observable.
- Setup reaches target code/state.
- Representative regression mutation would fail (invert steering; remove water classification; map walk to crawl; omit door collider toggle; skip ammo decrement; spawn loot in solid).
- Positive and negative cases; boundary/interruption/recovery where meaningful.
- Deterministic or flakiness documented; no arbitrary sleep as primary synchronization.
- E2E uses real controls; visual uses renderer; unit doesn't overclaim integration.
- Evidence linked; test ID maps to requirement and source.
- Known gaps, unsupported behavior and owner TBDs visible.

## Traceability status
PASS: adequate executable test meets oracle and evidence exists, adequacy review passed.
FAIL: unmet requirement/regression.
BLOCKED: unresolved owner decision, missing asset/device or infrastructure.
NOT TESTED: no adequate executed test.
MANUAL REVIEW: subjective visual/accessibility requirement awaits explicit acceptance.
SPEC ONLY: documented but no implementation/test proof.
Never promote SPEC ONLY, NOT TESTED, BLOCKED or MANUAL REVIEW to PASS because build/smoke succeeded.

## Owner decisions needed before threshold acceptance
All cities playable vs plan-only; wild grass vs cultivated farmland per map; functional vs decorative doors/interiors/roofs/stairs; vehicle handling envelope; target device/FPS/frame-time/memory/download budgets; multiplayer scope/authority; water interruption/drowning/vehicle rules; visual reviewer and reference imagery.

## Implementation sequence
1. Validate matrix against source/spec; mark each row current/missing/contradictory/TBD.
2. Add deterministic unit coverage for pure modules/state contracts.
3. Add integration harnesses for module boundaries and asset/fallback paths.
4. Strengthen Playwright tests/add real-control scenarios; record failures first.
5. Add rendered deterministic captures and semantic visual checklist; manual review separate.
6. Add traceability validator rejecting dangling requirement/test/evidence and invalid status promotion.
7. Run full suite, inspect traces/screenshots, report failures honestly, then update Issue #14.
