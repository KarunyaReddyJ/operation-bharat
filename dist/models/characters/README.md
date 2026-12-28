# Character assets and animation integration

## Bundled source assets

- `Military_Male_01.low.glb` and `Military_Female_01.low.glb`: Microsoft Rocketbox avatars, downloaded as optimized GLB conversions from the `ch-bas/rocketbox-threejs` distribution. Upstream Microsoft Rocketbox is MIT licensed; the unmodified license is in `LICENSE-ROCKETBOX.md`, with converter/source credits in `CREDITS.md`. The two selected models contain about 10,803 and 9,103 triangles and are about 0.90 MB and 0.79 MB.
- `ual/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb`: Quaternius Universal Animation Library Standard, 46 authored clips, CC0 1.0. License text is in the adjacent `License.txt`. Original pack: https://quaternius.com/packs/universalanimationlibrary.html. The pack source archive SHA-256 is `18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2`.

The models and clips are loaded locally. Rocketbox and Quaternius use different skeletons; `src/actors.js` retargets the 23 shared body joints from Quaternius `DEF-*` names onto the Rocketbox `Bip01` rig. Face and finger joints are not mapped. `SkeletonUtils.clone` gives each actor its own bones. The weapon group is parented under `Bip01 R Hand` after rig load so a hidden actor cannot leave the weapon behind on a vehicle.

## Authored clip mapping

- idle maps to `Idle_Loop`
- walk maps to `Walk_Loop`
- run maps to `Jog_Fwd_Loop`
- sprint maps to `Sprint_Loop`
- crouch maps to `Crouch_Idle_Loop`; crouch move maps to `Crouch_Fwd_Loop`
- aim maps to `Pistol_Aim_Neutral`
- fire maps to `Pistol_Shoot`
- reload maps to `Pistol_Reload`
- jump maps to `Jump_Start`; airborne/fall maps to `Jump_Loop`; landing maps to `Jump_Land`
- hit maps to `Hit_Chest`
- death maps to `Death01`
- vehicle maps to `Driving_Loop` (integrator can call `actor.setAnimationState('vehicle')`)

The code does not claim full authored coverage for several gameplay actions. There is no tactical rifle aim/fire/reload set, sprint start/stop, dedicated prone/crawl, hit variants, weapon swap, or jetpack clip in this pack. `prone` and `crawl` currently reuse crouch clips; `jet` uses the generic airborne loop. The clips are generic mannequin animations, not bespoke combat choreography. Full weapon-class hand alignment and offhand foregrip still need authored armed clips or a dedicated layered upper-body rig.

## Asset checksums

- male Rocketbox avatar: `d15d86538dbd856c8406d8be0e6d97c04734abf548855c67efd39cdc404a3071`
- female Rocketbox avatar: `f0cb69c43de5e12e36b3bc4bf6cafae7f6220890dfca33341226ee11f9e56bcb`
- bundled Quaternius GLB: `1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c`
- source UAL archive: `18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2`
