# Operation Bharat — Quality Enforcement Plan

## Goal
Bring the game and its verification evidence into alignment with the project art and gameplay skills. Never label a criterion PASS based only on a green build or an asset filename.

## Workstreams and criteria

### 1. Strict verification and evidence
- Use `art_skills/strict-game-verifier/SKILL.md` as the acceptance checklist.
- Track every criterion as **PASS**, **FAIL**, or **UNVERIFIED**.
- Attach automated test output, runtime captures, or reproducible manual steps to each claim.
- A passing CI run confirms only the checks it actually executes; it is not proof of full visual/gameplay quality.

### 2. Realism and asset provenance
- Follow `art_skills/REALISM_STANDARD.md`.
- Inspect authored assets, source/provenance, licenses, PBR materials, physical scale, model budgets, and LODs.
- Capture close-up and gameplay-distance evidence.
- Procedural/low-poly geometry is acceptable as a labeled blockout/fallback, not as final hyperrealistic art.
- Detect and report procedural fallback use in `src/weapons.js` and `src/actors.js` rather than silently treating it as final quality.

### 3. Character animation
- Validate posture, locomotion transitions, weapon attachment, aiming, camera framing, and gameplay-distance readability against `art_skills/character-animation/SKILL.md`.
- Record runtime evidence and any unsupported states as UNVERIFIED.

### 4. Weapon skins and gameplay loop
- Follow `art_skills/weapon-skins/SKILL.md`.
- Verify pickup, equip, reload, fire, hit feedback, reticle, and visual skin/material criteria.
- Add automated coverage where stable; otherwise provide repeatable manual test steps and captures.

### 5. Building architecture and world design
- Follow `art_skills/building-architecture/SKILL.md` and `art_skills/world-design/SKILL.md`.
- Check wall/interior shell visibility, doorway and loot overlap, collision boundaries, terrain seams, scale, and authored city/map composition.
- Validate from both close and normal gameplay camera distances.

### 6. Interface and controls
- Follow `art_skills/interface-design/SKILL.md`.
- Verify touch controls, graphics presets, menus, game mode launch/relaunch, and state feedback on a mobile viewport as well as desktop.

### 7. Vehicles and battle-royale flow
- Add/verify enter, exit, drive, reverse, and collision behavior for vehicles.
- Verify battle-royale boarding/drop, steering, landing, death/respawn, and relevant transitions.
- Aircraft currently noted as exterior-only: interior requirements remain UNVERIFIED until implemented and visually checked.

## Known coverage gaps from the initial audit
- Weapon pickup/equip/reload/fire/reticle flow.
- Vehicle enter/exit/drive/reverse/collision flow.
- BR boarding/drop/steer/land flow.
- Death/respawn and touch-control coverage.
- Graphics preset validation and full visual review.
- Character posture/camera, terrain seams, authored asset scale/materials, weapon attachment, and interior shell/collision evidence.
- Aircraft interior (current aircraft noted as exterior-only).

Existing tests such as `tests/e2e/gameplay.spec.js` and validators cover selected mode launch/relaunch, spawn collision, animation state, and doorway/loot overlap cases; expand coverage without assuming they cover the complete verifier matrix.

## Implementation order
1. Convert each skill criterion into a traceable checklist and identify testable vs. visual/manual items.
2. Add inexpensive deterministic automated tests for uncovered gameplay state transitions.
3. Add runtime diagnostics for procedural fallback assets and missing authored assets.
4. Fix reproducible gameplay, collision, animation, and interface defects in small scoped changes.
5. Capture runtime evidence for visual/art criteria; mark unresolved items UNVERIFIED and list concrete blockers.
6. Run repository validation, unit/e2e tests, and production build; report exact commands and outcomes.
7. Submit a reviewable PR. Merge only after tests pass and review/evidence is complete; do not silently merge unverified visual claims.

## Reporting rules
- Every criterion has status, evidence link/path, test or capture method, and notes.
- Never invent screenshots, asset provenance, licenses, or test results.
- Clearly separate implemented, automated-tested, runtime-observed, and not-yet-verified work.
- Preserve existing user work and avoid broad rewrites when a focused change suffices.

## Git workflow
- Work on `quality-enforcement-plan` (or scoped follow-up branches), not directly on `main`.
- Commit in coherent increments with descriptive messages.
- Open a PR against `main`, summarize changes and test results, and keep the PR unmerged if acceptance evidence is incomplete.
