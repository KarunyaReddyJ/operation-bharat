# Operation Bharat — Behavior QA and Graphics Regression

## Testing layers

1. GUI/browser scenario tests use Playwright to deploy a match, send real keyboard/mouse input, interact with UI controls, and capture browser/page/network failures.
2. Scenario setup hooks are only available in Vite development with `?e2e=1`; they can position an actor in authored terrain coordinates, set input, sample hydrology, and capture runtime state. They are never shipped in production.
3. Simulation-only browser mode `?e2e=1&noRender=1` is a functional-test optimization for software-renderer/CI environments. It starts the game and executes simulation/UI input, but skips draw submission. It is not a visual or graphics acceptance test.
4. Rendered visual tests must use normal `?e2e=1` mode, record in-game screenshots, inspect console/network errors and compare actual images. No-render screenshots must never be used to claim visual fidelity.
5. GitHub Actions runs build, artifact/model checks, and E2E browser suite on PR/push, with a scheduled nightly run. Failures upload Playwright report, traces, screenshots, and scenario JSON evidence.

## Current implemented action scenarios

- Idle → walk → sprint → jump → land on dry terrain; assert translation, relative sprint speed, vertical jump response, finite position/velocity, survival and browser errors.
- Musi river hydrology sample → actor movement at river coordinate → return to dry terrain; assert water is detected, state remains finite, player remains alive and no unexpected HTTP/page errors.
- Fire → reload → weapon slot switch; assert ammo state and selected weapon index remain valid.
- Vehicle enter → accelerate → verify world position changes → exit; assert occupied state and player control/visibility restore.
- Door open → close through E interaction; assert door state changes and returns.
- Nightly High graphics setting builds canopy near/mid/far LOD and crossed-blade grass instances; verifies populated batches and no page errors. This is a world-build smoke test, not a visual-quality benchmark.

## Expansion matrix (not yet closed)

- Locomotion: backward walk/sprint, strafe, diagonal normalization, slope/ridge, stairs, ledge fall, collision wall, jump over obstacle, crouch/prone, idle resume, fall/land recovery.
- Water: shallow shoreline, river/deep water, entry/exit, jump/jet into water, swimming animation/camera, drowning/health, vehicle near shore, water/terrain collision agreement.
- Character: weapon aim/fire/reload/swap pose, right/off-hand grip, foot planting, head/torso yaw, death/respawn, skin/rig clip compatibility, first/third person, gear clipping.
- Vehicle: every class, entry/exit sides, forward/reverse/turn/brake, collision with walls/vehicles/terrain/water, seat pose, camera, dead player, out-of-bounds and cleanup.
- Interactions: doors, loot types, medkits, inventory full, repeated key/touch, out-of-range, interrupted actions, overlays, menu return/redeploy, scoreboard/shop/weapon slots.
- Match lifecycle: aircraft boarding/drop, parachute/jetpack, safe zone, bots, death, respawn, victory/defeat, round restart, cleanup and repeat match.
- Browser/device: mobile portrait/landscape, resize, touch controls, quality settings, 30/60 Hz timing, FPS/memory, WebGPU/WebGL fallback, missing/slow assets, offline fallback, page/console errors.

## Acceptance rules

- A scenario is PASS only after the real action sequence runs and its measurable expected state is asserted.
- Build, model parse, asset HTTP response or screenshot alone does not prove gameplay or visual quality.
- Failure evidence includes seed, action sequence, state snapshots, Playwright trace, screenshot/video when rendered, browser console, failed HTTP requests and game version.
- Procedural/blockout assets remain UNVERIFIED for hero realism. Final graphics acceptance requires close and normal gameplay-distance captures under game lighting, plus mobile performance.
