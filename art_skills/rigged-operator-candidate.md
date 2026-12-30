# Rigged Military Operator Candidate — Compatibility Gate

## Candidate
- Model: Military Male 03 (models.codelove.in Rigged Professions)
- Source: https://models.codelove.in/models/military-male-03/
- License: MIT (license embedded in GLB and source page; retain license)
- Format: GLB / glTF 2.0
- Download size: 1,789,056 bytes
- Mesh: 15,517 triangles, 12,083 vertices
- Materials: 5
- Embedded PBR textures: 10 × 1024 px
- Height: 1.85 m
- Skeleton: 80 joints, Rocketbox Bip01 naming; no animation clips embedded
- Project Cloudinary public ID: `operation-bharat/characters/military-rigged-candidates/military-male-03.glb`
- Versioned delivery: https://res.cloudinary.com/dn9zudir8/raw/upload/v1798647737/operation-bharat/characters/military-rigged-candidates/military-male-03.glb

## Why it is a candidate
It is a higher-detail, PBR-textured and rigged alternative to the existing Rocketbox `*.low.glb` male model. The 80-bone hierarchy uses the same Bip01 naming family as the current player model and is compatible in principle with the existing UAL retarget mapping. It has no embedded clips, so the project's existing animation bank must retarget and be tested on it.

## Acceptance before final player art PASS
- Runtime GLB loads via Cloudinary and skeleton contains 80 joints.
- Retargeted locomotion clips are present and drive actual skinned mesh (not merely mixer actions).
- Verify idle, walk, run/sprint, jump/fall/land, aim, fire, reload, death and vehicle pose in gameplay camera.
- Inspect weapon socket and both hand contacts in close view; no floating rifle, wrist twist, shoulder clipping or incorrect finger grip.
- Inspect foot planting, knee bend, helmet/gear clipping, body proportions, PBR texture response and silhouette in neutral and game lighting.
- Compare close-range and normal gameplay captures; test mobile GPU/frame budget and memory.
- If any check fails, revert male player path to existing asset and leave candidate status UNVERIFIED.

Publisher calls the model game-ready/realistic, but it is mid-poly rather than scan-level photorealism. Final fidelity still needs in-engine evidence.
