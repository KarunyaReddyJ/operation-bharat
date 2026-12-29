# Character and Animation Production Skill

## Mission

Build a correct human operator for Operation Bharat and animate that human with weapon-class motion. The player and the lobby must see the same person. A capsule body, a sphere head, tube limbs, or a backpack floating off the torso is a different creature and is a fail, even if it is tinted blue or red and holds a gun.

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md) before making or approving any visible model. The Rocketbox `Military_*_01.low.glb` files (about 9–11k triangles, no mapped face or finger joints) and the capsule group inside `createActor` are baselines and loading resilience. They are not the finished operator.

## The human

Use [`../reference-gap-review.md`](../reference-gap-review.md) for the close-range anatomy, gear, pose, and material gap visible in the user's reference. The current low-baseline character is far from that target; correct rig retargeting alone does not close the art gap.

Target a grounded near-future Indian tactical operator at the existing 1.78 m game scale, Y-up, +Z forward, through the Three.js GLTFLoader path in [`src/actors.js`](../../src/actors.js).

- Head height is about one-seventh to one-eighth of total height. Neck, shoulders, elbows, wrists, hips, knees, and ankles connect. Nothing floats. Feet plant on the terrain sample, including slopes.
- Hands are visible volumes with a thumb and finger mass that close on the grip and foregrip. A sphere or mitten at the wrist is not a hand.
- Face, ears, and neck read as a person under the helmet. A ball with a rectangular visor slab does not.
- Gear is layered and attached: helmet and hardware, plate carrier, pouches, boots, gloves, and the twin-thruster jetpack on the back. Team color tints approved cloth and armor only. Skin, visor glass, rubber, and metal keep their own response. Friendly operators use blue and charcoal on those cloth regions. Opposing operators use red and charcoal. Do not lerp the whole material set toward the team color.
- Male and female operators are both full humans with distinct silhouettes and gear, not a hue swap of one mesh and not a second capsule.
- Friendly and enemy readability stays intact at third-person gameplay distance. Close range must still show seams, fasteners, cloth versus plate, and a real grip.
- Keep the actor capsule and visible rig in one coordinate frame. Verify feet, head, gear, and weapon against terrain, door frames, furniture, vehicle seats, and cabin bounds; the rig must not enter solid visible props or render outside a vehicle it occupies.

The capsule group in `createActor` may stay invisible while a GLB loads. It must not be the character shown in a match, a kill cam, or the menu. If the authored GLB fails to load, show a clearly labeled blockout and report the missing asset. Do not turn the capsule on and call it the operator.

## Animation detail

Use authored, rigged clips. Code may select, blend, and layer them. It must not replace full-body motion with hand-written joint angles, and it must not pretend a bind pose is an animation.

Inspect actual clip names and preview poses before wiring them. The current Quaternius retarget maps rifle, shotgun, sniper, SMG, and launcher actions onto pistol clips, and it reuses crouch for prone and crawl. That mapping is a gap. Replace it.

Required coverage, with a separate upper-body or full-body set per weapon class where the grip changes (rifle, shotgun, sniper, SMG, launcher, pistol):

- Locomotion: idle, walk, jog, sprint, plus start and stop so the body does not pop between loops.
- Vertical: jump takeoff, fall, landing, and a jet or airborne pose that keeps the jetpack on the back and the legs in a controlled flight shape.
- Stance: crouch idle and crouch move, prone idle and crawl. Crouch clips are not prone.
- Combat: aim idle and aim move, fire with a short additive recoil on the weapon and upper body, reload, and weapon swap. The off hand stays on the foregrip. The muzzle stays on the gameplay ray. Do not map rifle fire or reload to `Pistol_Shoot` or `Pistol_Reload`.
- Reactions: hit and death.

Cross-fade with bounded times. Consume root motion only when movement code explicitly uses it. On slopes, keep the feet on `terrainSurfaceHeight` rather than leaving the rig floating or sunk. A clip may cover two weapons only when the grip and silhouette stay plausible for both; record that exception.

Face and finger joints that the Rocketbox low rig does not provide must be solved on the upgraded humanoid, not ignored and then described as done.

## Asset research and rights

Prefer a downloadable GLB/glTF with PBR textures, a named humanoid skeleton, clear clip names, and a license that permits bundling and modification. Record author, asset URL, exact license, changes, and source checksum beside the files. Do not use protected game rips or claim CC0 without the original source. Community mirrors are discovery aids only.

References for craft, not for copying a game's character:

- Quaternius Universal Animation Library (official CC0 pack): https://quaternius.com/packs/universalanimationlibrary.html
- Khronos glTF overview: https://www.khronos.org/gltf/
- Poly Haven model standards: https://docs.polyhaven.com/en/technical-standards/models

## Implementation boundaries

- Own [`src/actors.js`](../../src/actors.js), any actor animation module it needs, and [`public/models/characters/`](../../public/models/characters/) plus license and attribution files. Update [`public/models/characters/README.md`](../../public/models/characters/README.md) so the clip-to-state map matches what actually plays.
- The lobby preview is owned with the interface skill, but this skill must expose a loadable operator the menu can show. Do not leave the menu pointing at the capsule.
- Keep load failure graceful. The old capsule stays hidden and labeled as a fallback, never as the visible actor.
- Reuse GLB geometry and materials through the asset cache. Clone materials before team recolors. Avoid per-frame allocation in animation updates.
- Public state names stay: `idle`, `walk`, `run`, `sprint`, `jump`, `fall`, `land`, `crouch`, `crawl`, `aim`, `fire`, `reload`, `jet`, `hit`, `death`, plus weapon id so aim, fire, and reload can pick the right clip.

## Retarget mapping invariant

Three.js `SkeletonUtils.retargetClip` maps **target bone name to source bone name**. Check exact names from each GLB before editing the table; punctuation and spaces are significant. The UAL source rig uses `DEF-hips`, `DEF-spine.001`, `DEF-upper_arm.L`, and related names. Rocketbox target bones use names such as `Bip01 Pelvis`, `Bip01 Spine`, and `Bip01 L UpperArm`. A clip with tracks but no matched target bones is not usable locomotion. Inspect animated bounds and upright orientation, not only action counts.

Run `npm run validate:models` after changing a rig, clip bank, or retarget table. It confirms exact source and target node names and that walk, jog, and sprint each animate both thighs, both shins, and both upper arms. At runtime, expose and assert the selected animation mode; a loaded character left in a bind pose is a failure. Assert that the weapon mount is parented to the resolved right-hand bone and measure its world-space offset. Apply recoil relative to a saved mount transform so it cannot move the gun away from the grip. Add browser checks for a sampled locomotion pose with both leg bones changing over time; a rotating foot with static thighs/shins is a failure.

## Acceptance evidence

Deliver a model and clip inventory, license evidence, a clip-to-state map that names the weapon class, approximate triangle and texture sizes, and the exact files changed. Run `npm run build`. In a browser, inspect idle, run, sprint, jump, land, crouch, prone, aim, fire, and reload from third person and first person, for at least the rifle and one second weapon class. Confirm the figure is a human at gameplay distance and at close range, with hands on the gun and feet on the ground. Include regression checks for capsule/prop overlap, spawn anchors, and vehicle/aircraft occupancy. A green build does not prove that.
