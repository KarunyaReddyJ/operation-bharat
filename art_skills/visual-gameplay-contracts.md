# Visual + Gameplay Behavior Contracts

This is a behavior-oriented quality gate for a GUI-driven 3D game. A green build is not proof of visual realism. Keep the following gates separate and report each as PASS, FAIL, or UNVERIFIED with test/capture evidence.

## Runtime asset gate
- Each authored GLB/GLTF must pass Khronos glTF validation, contain renderable primitives, and resolve all external texture/buffer URIs locally.
- Runtime test must load the active operator, animation bank, and catalog weapons without silent placeholder substitution; missing authored assets must be surfaced in diagnostics.
- Cloud delivery and local fallback URLs must be checked for exact path, correct MIME/body, and fallback behavior. A successful local load alone does not prove Cloudinary delivery works.
- Provenance/license and target role (hero/near, mid, distant, blockout) must be documented. File presence or triangle count is not a realism rating.

## Behavior contracts (automatable)
- Aircraft forward vector aligns with the route's world-space velocity; no crab/sideways flight. Verify both transform math and an in-engine screenshot from a fixed observer.
- Character locomotion transitions follow actual velocity; no walking-in-place while stationary or sliding while idle. Weapon mount is attached to the correct hand socket; off-hand grip stays explicitly unverified unless measured.
- Camera modes preserve expected actor framing, controls, and collision; camera transitions must not clip through world geometry or remain inside vehicle shells.
- Rendered model bounds and collision bounds agree within declared tolerances; door capsule sweeps, loot anchors, vehicle boarding, aircraft drop/landing, and spawn points remain reachable and non-overlapping.
- Menus, mode/map launch, relaunch/cleanup, death/respawn, touch controls, and graphics presets must produce deterministic state transitions without stale match objects.
- Capture browser console/page errors, failed network requests, missing asset diagnostics, and WebGL/WebGPU initialization failures in test output.

## Visual review gate (human or image-assisted)
- Capture authored models in neutral studio light and actual gameplay light at close and ordinary gameplay distances.
- Review silhouette, proportions, material response, texture scale, UV seams, rig/pose, clipping, ground contact, regional identity, and scene composition. Compare to the relevant art skill and approved reference, not only a previous screenshot.
- Procedural meshes, low-poly placeholder models, generated building shells/interiors, and unverified vegetation/terrain must remain visibly/metadata marked as blockout or UNVERIFIED; never pass them as hyperrealistic final art.
- Record asset family, scene/camera/lighting, resolution, browser/GPU, evidence path, and reviewer result. Screenshot diffs detect regressions, not realism by themselves.

## Current baseline and known limits
- Bundled model structural/rig contracts pass the current validator; 29 models are validated, but Khronos warnings are reported and require triage rather than being treated as clean.
- Character and weapon visual fidelity, hand grip, authored building interiors, detailed regional terrain/vegetation, and aircraft interior remain UNVERIFIED / below final-art gate.
- This contract is a test scaffold, not a declaration of near-complete hyperrealism. Close the asset and evidence gaps with reviewed models, materials, runtime captures, and performance profiling.
