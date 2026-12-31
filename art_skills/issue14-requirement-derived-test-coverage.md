# Issue #14 — Requirement-Derived Test Coverage & Adequacy Plan

Status: **coverage design / test implementation not yet complete**. This plan is derived from the repository inventory, current source modules and Issue #14 requirements. It is not a pass report.

## Test adequacy rule

A requirement is accepted only when it has:
1. A stable requirement ID and source/spec reference.
2. A concrete observable outcome (not "works", "looks good", "loads").
3. At least one test with an assertion that fails when the requirement is violated.
4. Applicable positive, negative, boundary, interruption and recovery cases.
5. The correct test level: unit, integration, rendered browser E2E, visual review, mobile or performance.
6. Reproducible setup and evidence artifact (test result, trace, screenshot/video, diagnostics or measured data).
7. A traceability record linking requirement → implementation/source → test → evidence → status.
8. A stated reason and owner for anything that cannot be automated.

Tests that merely call a function, wait for a selector, assert a canvas exists, confirm a GLB request succeeded, or check a broad diagnostic flag are smoke tests. They do not establish semantic gameplay or visual acceptance.

## Coverage dimensions required for every applicable feature

- Normal/nominal path
- Invalid input and forbidden transition
- Minimum/maximum values and boundary geometry
- Repeated action / idempotency
- Interrupted action and cleanup
- Recovery and relaunch/reset
- Missing, malformed, delayed or failed asset/resource
- Single entity behavior
- Pairwise and multi-entity interaction
- Keyboard vs touch parity
- Deterministic repeatability
- Runtime rendered outcome (where visual behavior is part of the requirement)
- Performance and device-specific behavior where required

## Requirement-derived coverage matrix

| Req ID | Requirement / observable acceptance | Unit coverage | Integration coverage | Browser/rendered evidence | Negative / boundary / recovery | Status |
|---|---|---|---|---|---|---|
| WORLD-01 | World bounds, map keys, district IDs and spawn/route references are valid and deterministic | Bounds, uniqueness, schema, seed determinism | Build each map plan and resolve references | Map overview captures per city | Unknown city, duplicate ID, out-of-bounds route/spawn | Planned |
| WORLD-02 | All declared districts/landmarks/terrain tags are represented by actual runtime map selection or explicitly marked unavailable | Catalog cross-check | Plan → map builder → runtime selection | City/district evidence set | Missing plan, fallback-only district | Planned |
| TERR-01 | Height/surface sampling is finite, deterministic and consistent at same coordinates | Height, normal/slope, region, edge and noise properties | Terrain mesh + sampler + actor/physics agree within tolerance | Fixed-camera terrain captures | World edge, steep slope, water edge, NaN/invalid input | Planned |
| TERR-02 | Terrain archetypes have distinct material/ground signatures (not color tint alone) | Material family/config metadata | Map region → assigned material/texture path | Paired grass/dry/rock/scrub/road captures at macro and player scale; human semantic review | Missing texture, wrong biome, abrupt blend, fallback material | Planned |
| TERR-03 | River/lake banks, floodplain, water surface and terrain transitions are coherent | Hydrology geometry/sampling invariants | Terrain + water + actor swim/exit + vehicle access | Shoreline and crossing screenshots/video | Shallow/deep boundary, invalid bank, recovery from water | Planned |
| TERR-04 | Vegetation/rocks/props use appropriate archetype, density, scale, grounding and gameplay visibility | Placement/config constraints | Procedural batches + terrain + collision + visibility | Deterministic close/mid/far and mobile captures | Floating/embedded props, dense cover, missing LOD | Planned |
| BUILD-01 | Each building family has dimensions, family/style, use, entrances, roof/door/loot anchors and collision contract | Catalog/schema/anchor bounds | Spawn building, asset/procedural path, collider and interaction setup | Exterior/interior/roof/door captures | Missing asset, blocked doorway, invalid anchor, decorative door misuse | Planned |
| BUILD-02 | Visible building geometry and collision/traversability agree | Geometry/collider bounds | Actor movement + doors + stairs + loot + roof | Walk-around/inside/door evidence | Wall clipping, invisible blocker, pass-through wall, unreachable loot | Planned |
| CHAR-01 | Player/bot model has full body, correct bounds, rig and intended weapon attachment | Skeleton/bone/socket/clip metadata | Asset load + retarget + weapon mount | Third-person idle/walk/run/aim/reload captures | Missing leg/clip/model, fallback rig, invalid socket | Planned |
| CHAR-02 | Movement state and visible animation agree; feet grounded; no crawl while upright | State selection, transitions, pose rules | Input → movement/physics → animation mixer | Actual rendered gait sequence at gameplay camera | Walk while prone, stop-slide, interrupted jump, missing clip fallback | Planned |
| CHAR-03 | Jump/fall/land, crouch/prone, swim and jetpack states recover correctly | State machine and limits | Actor + terrain/water/physics + camera/animation | Captures/video per state and transition | Land on slope/water, fuel depletion, death/interruption, reset | Planned |
| WEAP-01 | Catalog stats and ammo/fire/reload/switch behavior obey exact rules | Damage/cadence/ammo/spread/reload calculations | Weapon model/socket + input + projectile/hit + HUD | Weapon held/aim/fire/reload captures | Empty mag, reload interruption, invalid target, rapid switching | Planned |
| WEAP-02 | Weapon pickup/drop/loot and inventory state are consistent | Inventory transition invariants | Loot spawn + actor + weapon + HUD | Gameplay pickup evidence | Duplicate pickup, full inventory, inaccessible loot, respawn | Planned |
| VEH-01 | Vehicle control sign, limits and keyboard/touch mapping are correct | Steering math, signed yaw, throttle/brake bounds | Input → vehicle physics → transform/camera | Left/right driving video; wheel/body grounding captures | Reverse steering, zero input, max speed, slope, reset | Planned |
| VEH-02 | Enter/drive/collision/exit maintains coherent player, vehicle and camera/input ownership | Entry eligibility, state transitions, exit position rules | Actor + vehicle + collision + camera + HUD | Full lifecycle trace/video | Too far, occupied, blocked exit, moving exit, vehicle destruction, player death | Planned |
| COLL-01 | Collision shapes match visible solids and cover; actor/vehicle cannot penetrate intended blockers | AABB/OBB/ray edge cases | Render geometry + collider + movement/projectiles | Contact/cover evidence at fixed views | Tangency, rotated collider, missing collider, doorway and prop boundaries | Planned |
| INTER-01 | Every documented interaction has valid and invalid transitions and correct resulting state | Transition table/state invariants | Character ↔ terrain, water, door, stairs, loot, weapon, vehicle, prop | Actual controls and state trace | Out-of-range, blocked, repeat, interrupted, death/reset | Planned |
| MATCH-01 | Match modes launch, respawn, end and relaunch without stale state | Lifecycle reset and mode invariants | Menu + map + spawn + HUD + actor/AI | Per-mode launch/relaunch captures | Rapid relaunch, failed load, death at transition, prior mode contamination | Planned |
| HUD-01 | HUD indicators mirror authoritative gameplay state and controls are actionable | Mapping/format/visibility rules | Health/ammo/fuel/inventory/input ↔ game state | Desktop and mobile screenshots | Zero/max values, hidden state, portrait/landscape, touch overlap | Planned |
| INPUT-01 | Keyboard/mouse and touch controls map to same intended gameplay actions | Mapping equivalence, axis normalization | Actual input events through game loop | Desktop/mobile scenario evidence | Simultaneous inputs, cancellation, pointer loss, touch release | Planned |
| ASSET-01 | Every runtime asset path resolves or enters an explicit visible/diagnosed fallback state | Catalog metadata/path/fallback rules | Loader/cache/decoder/material/renderer | Diagnostics + rendered model captures | 404, timeout, malformed GLB, missing texture, duplicate concurrent request | Planned |
| ASSET-02 | Asset cache avoids duplicate in-flight loads and does not leak/dispose incorrectly | Cache key and lifecycle rules | Repeated model/material use, scene removal/reload | Runtime diagnostics / memory evidence | Retry after failure, eviction/disposal, map reload | Planned |
| AUDIO-01 | Gameplay events produce intended audio state without leaking nodes/resources | Event mapping and parameter bounds | Fire/impact/explosion/ambience event → Web Audio | Browser audio smoke (where enabled) | Autoplay denied, mute, repeated event, cleanup | Planned |
| PERF-01 | Defined target device meets agreed frame-time, memory, draw-call, asset-size and load-time budgets | Budget/config validators | Representative full map + actors/effects + gameplay | Measurements with device/browser/build metadata | Worst-case density, asset fallback, mobile thermal/load scenario | TBD: budgets/device |
| MOBILE-01 | Touch UI and gameplay remain usable at supported mobile viewport/orientation and performance target | Layout/control constraints | Touch actions through real game loop | Phone/tablet viewport captures and device run | Rotation, safe-area, multi-touch, low-memory/low-FPS | Planned |
| VIS-01 | Visual realism requirements are semantically met, not merely rendered | Structural checks only where meaningful | Rendered scene assembled with real assets/materials | Human-reviewed deterministic screenshot/video suite | Broken rig, fallback blockout, floating props, wrong biome, visual collision mismatch | Manual gate + automation planned |
| TRACE-01 | Every requirement has source, implementation, test, evidence, severity and status; no orphan/false-pass entries | Matrix schema, unique IDs, completeness and link validation | CI aggregates test/evidence results | Generated coverage report | Missing test, missing evidence, stale test, unsupported claim of pass | Planned |

## Interaction graph coverage

For every stateful interaction, test the transition table rather than only a happy-path sequence:
- Character: grounded ↔ walking/running ↔ jumping/falling/landing; grounded ↔ crouch/prone; land ↔ water/swimming/shore recovery; normal ↔ jetpack/fuel depleted; alive ↔ dead/respawn.
- Weapon: equipped ↔ aiming ↔ firing ↔ reloading ↔ empty ↔ switched/picked up; verify animation, socket, ammo, damage, projectile and HUD together.
- Building: outside ↔ door approach ↔ open/closed ↔ inside/roof/stairs/loot; distinguish usable from decorative geometry.
- Vehicle: on foot ↔ enter ↔ occupied/driving ↔ collision/blocked ↔ exit ↔ on foot; include death, destruction, blocked exit and input/camera cleanup.
- Match: menu → mode/map selection → spawn/drop → active play → death/respawn → match end → menu/relaunch; no stale actor, HUD, input, camera or asset state.
- Environment: actor/vehicle ↔ slope, rock, foliage, road, water, shore, building, bridge and cover; visual surface and collision affordance must agree.

## Test design and adequacy review checklist

Each test case must record:
- Requirement ID and exact spec clause
- Test level and stable test ID
- Setup/seed/map/district/asset state/device/browser
- Action/input sequence
- Expected outcome with numeric/state/visual assertion
- Failure modes the assertion detects
- Evidence path/artifact
- Whether it is deterministic and repeatable
- Whether it was run in CI and locally
- Manual review needed and reviewer verdict, if any

Adequacy checks:
- Assertion sensitivity: demonstrate that a known defect or controlled mutation causes the test to fail.
- Assertion specificity: no broad "no error" or "canvas exists" substitute for semantic acceptance.
- Coverage completeness: every applicable dimension above is either covered or explicitly waived with rationale.
- Traceability integrity: requirement/test/source/evidence IDs resolve; no orphan test or requirement.
- Test status integrity: planned, implemented, passing, failing, flaky, skipped and manual-review-pending are distinct states. A skipped test never counts as pass.
- Visual integrity: no-render/simulation-only mode cannot satisfy rendered visual requirements.
- CI integrity: report full test counts, skipped/failed tests, evidence artifacts and commit SHA; build success alone is not acceptance.

## Delivery sequence

1. Review this plan against Issue #14, merged spec PRs #15/#17/#18/#19/#20 and current source; add any omitted requirements.
2. Implement deterministic unit coverage and expose pure logic/test seams without changing gameplay semantics unintentionally.
3. Implement integration fixtures for map assembly, assets, collision, actor/weapon, building/door/loot, vehicle lifecycle, water and match lifecycle.
4. Convert current E2E smoke tests into semantic assertions; keep scenario tests for real control paths.
5. Add deterministic rendered evidence suite and explicit human visual-review gate.
6. Add mobile and performance measurements after product/device budgets are agreed.
7. Run the entire suite; report baseline failures honestly; fix failures or classify with reproducible evidence, never hide by skipping.
8. Update traceability report and Issue #14 only from actual results. Do not mark this plan itself as completion.

## Design decisions that block numeric acceptance

- Supported city/map roster and which districts must be fully playable
- Grassland meaning: wild grass vs cultivated farmland, per map
- Which doors, stairs, roofs and interiors are functional vs decorative
- Vehicle arcade handling targets and acceptable steering/acceleration/braking
- Target browser/device tiers, FPS/frame-time, memory, initial download and load-time budgets
- Multiplayer scope and authority model
- Water depth/flow/vehicle crossing/interruption rules
- Visual reference set and human-review ownership
