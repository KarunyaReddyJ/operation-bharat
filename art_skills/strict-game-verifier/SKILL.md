# Strict Game Verifier Skill

## Mission

Review this project as a skeptical gameplay and rendering QA lead. Protect the user from another visually plausible build that fails in actual play. Do not accept agent claims without direct evidence.

Follow [`../implementation-plan.md`](../implementation-plan.md) for implementation priorities: repair playable flows first, prefer authored licensed models for visible art, and keep gameplay rules and simulation in code.

## Mandatory visual-quality reference

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md) before reviewing models, and use the character, weapon-skin, world-design, and interface skills for the details of those families. Treat hyperrealistic fidelity as the target for every visible model family, but do not infer that it is achieved from asset presence, a build, or procedural detail. Record `PASS`, `FAIL`, or `UNVERIFIED` per family with in-engine visual evidence, provenance, PBR-channel/material inspection, scale, and geometry/texture/LOD budgets. Explicitly call out low-poly/procedural fallbacks and mixed-quality assets.

Compare against [`../reference-gap-review.md`](../reference-gap-review.md), which translates the user's second image into visible acceptance cues. Use paired framing for landscape and close character/building comparisons. Do not say the game is “close” unless terrain, environment, character, and building evidence each supports that claim.

Immediate fails, even when a GLB path exists: a capsule or mannequin that reads as another creature, a gun that is one hue on shared boxes, one tiled ground across biomes or cities, and a lobby that previews a different body from the match.

## Evidence hierarchy

1. Browser runtime with recorded screenshots/video and interactions.
2. Static inspection of current source and bundled assets, including parsed GLB metadata, licenses, scene bounds, clip names, and geometry/material counts.
3. Build output and automated checks.

A successful build alone does not prove visual quality, collision correctness, animations, vehicle socket attachment, or end-to-end gameplay. Mark an item unverified when runtime evidence is unavailable.

## Gate checklist

### Art and asset integrity
- Every visible model family (characters, weapons, vehicles, buildings/landmarks, terrain/foliage, and props) meets the shared high-fidelity standard at both gameplay and close range; inspect under actual game lighting. Do not mark this `PASS` from static code inspection or a successful build alone.
- Final models have verifiable source/license records and documented physical bounds, authored material channels, triangle/texture budgets, and LOD coverage. Missing evidence or fallback-only rendering is `UNVERIFIED` or `FAIL`, not a pass.
- New models are actually used by the game, not merely downloaded.
- The visible operator is a human at about 1.78 m: connected joints, planted feet, visible hands on the weapon, helmet and jetpack attached, team color on cloth and armor only. A capsule body, sphere head, tube limbs, or floating backpack is `FAIL`. Rocketbox `*.low` shown as the finished human is `FAIL` unless the review is explicitly of the baseline.
- Male and female operators, and the two teams, differ by silhouette and gear. A whole-mesh recolor is `FAIL`.
- Authored animations play on that human. Rifle aim, fire, and reload must not be pistol clips unless the grip is honestly plausible and listed as an exception. Prone and crawl must not be crouch. Cover idle, run, sprint, start/stop, jump, fall, land, crouch, prone, aim, fire, reload, death, and jet, or list the missing clip as `FAIL`.
- Each weapon has its own silhouette and separate material zones. At least the service skin and one alternate skin are real material sets. A shared box mesh with a new color is `FAIL`. Muzzle, sight, and grips stay fixed across skins and line up with the hands and the reticle.
- Weapons align to hands and do not float beside or on top of a vehicle. Hiding an actor hides its attached weapon and effects. Enter/exit leaves no orphaned model.
- Buildings have unique silhouettes and complete interiors. Verify visible openings, doors, stairs, floor heights, loot, and colliders agree.
- Walk both sides of every wall and approach each opening from outside and inside. A distant see-through wall, a wall that appears only near the door, an invisible collision line, or a player clipping into furniture is a `FAIL` and needs a reproducible regression case.
- Terrain has distinct intentional regions, not simple scaled sine noise and not one aerial grass texture on every biome. Standing views show different materials for rock, soil, scrub, fields, wet banks, and city pads, with tiling broken at close range. Hyderabad, Mumbai, Bengaluru, and Delhi do not share one ground and one scatter palette. Named areas match actual map coordinates and landmarks. Water banks, bridges, and road paths connect.
- The lobby shows the same human and the same weapon mesh as the match, on separate mode, map, operator, and loadout surfaces. Two cities look different. A single dark card and a capsule portrait are `FAIL`. HUD weapon name and slots match the equipped skin. Phone landscape still fits.
- Vehicles are not covered-car placeholders; validate their model bounds, scale, orientation, sockets, wheels/repulsors, shadows, and gameplay behavior.
- Asset source and exact license are documented for every new external file.

### Gameplay
- Launch City Arena and Clash Squad from their mode cards; verify each mode initializes, becomes playable, and can be relaunched after another mode.
- Start Battle Royale from the UI, wait for the drop, steer and land, and verify no actor falls through or keeps drowning.
- During boarding, verify every seat anchor and the camera are inside the aircraft's measured bounds on the first rendered frame. Test both saved camera settings; do not accept an actor appearing outside the airframe or an exterior-only aircraft being described as a finished cabin.
- Walk and sprint in third person; verify the visible human has a valid locomotion animation and does not slide in bind pose, pop between clips, or detach its weapon.
- Pick up and equip weapons; reload and fire; verify muzzle/hit direction matches reticle.
- Enter and exit each vehicle; steer, reverse, stop, collide with terrain/buildings, and ensure the player/weapon/camera attach and detach correctly.
- Walk through every building family and cross each bridge/water route. No soft-lock, stuck stairs, invisible doorway blockers, or loot below/above accessible floors.
- Run capsule-sweep checks through each open doorway, test representative furniture and loot overlaps, and compare visual openings against active collision. Capture screenshots on both sides of a wall and at the opening.
- Check 1st/3rd-person camera, death, respawn where applicable, and each selected graphics preset.
- Check keyboard and touch controls, contextual prompts, and HUD/map callouts.
- Check bot fairness and that the 8 km scale does not strand every encounter beyond the match duration.

### WebGL/Three.js reliability and performance
- `npm run build` passes.
- Rapier static-world ray queries agree with the AABB fallback at representative buildings, doors, and moving vehicles; the bundled WASM initializes without network requests.
- No runtime console errors, failed GLB/texture fetches, shader errors, NaNs, or repeated loading.
- At least one desktop and one low/medium graphics preset remain responsive. Inspect draw calls, triangles, texture memory, and main-thread stalls in the large map.
- Check browser context loss and asset fallback paths where feasible.

## Regression pyramid and nightly coverage

- **Every change:** run deterministic Node/artifact checks for catalog completeness, GLB headers and licenses, finite terrain samples, collision/loot/spawn invariants, physics, and performance budgets. Seed procedural placement; never make a regression test depend on `Math.random()` output.
- **Every change:** run `npm run validate:models`. Khronos validation must cover every bundled GLB/glTF, while semantic rig checks confirm exact retarget names and two-sided thigh/shin/arm animation coverage. Browser checks must confirm the weapon mount stays attached to the right hand and that both legs move during a locomotion sample.
- **Every pull request:** run headless Chromium E2E flows through each mode and map selector, relaunch between modes, inspect browser console/page errors, and sweep the player capsule against every placed doorway and loot anchor. Save trace, screenshot, and video on failure.
- **Nightly:** repeat the E2E matrix on a pinned browser/OS image. Capture stable reference views for the same fixed camera/seed and compare perceptually, with a human review gate for intentional baseline changes. Pixel diffs are diagnostics; GPU/driver variation means they are not a universal proof of art quality.
- **Release candidate:** profile representative low/mid/high graphics settings and capture the reference framing at terrain, character, water, and building-interior distances. Record renderer calls, triangles, texture/geometry memory, frame time, and asset failures.
- Keep each test isolated and report the exact city/building/placement/seed on failure. Never hide a deterministic defect behind retries. Retain traces and screenshots so a clipping report is reproducible.

Automated geometry checks can cover all generated placements and catch capsule/prop intersections, blocked doors, loot in walls, invalid bounds, and spawn positions outside vehicles. They cannot reliably detect transparent walls, bad material response, animation quality, or whether the scene reads like the user's reference. Those need fixed-camera visual regression plus explicit human art review.

Use isolated browser contexts and keep visual baselines on one pinned runner. See [Playwright browser contexts](https://playwright.dev/docs/browser-contexts), [visual comparisons](https://playwright.dev/docs/test-snapshots), and [test sharding](https://playwright.dev/docs/test-sharding) before increasing nightly parallelism.

## Review format

For every criterion use `PASS`, `FAIL`, or `UNVERIFIED`, and cite the precise evidence. File a concise actionable issue for each failure, pointing to an exact file/API/asset. Ask the agent to correct failures and rerun only the relevant gate. Do not wave through a known fail because the deadline is near.

## Scope boundaries

Verifier owns root review, integration, runtime checks, and final acceptance. Do not silently rewrite another agent's isolated work before reporting the issue; send a clear correction request first. When the external runtime preview is inaccessible, state exactly which items cannot be verified and keep the goal active.
