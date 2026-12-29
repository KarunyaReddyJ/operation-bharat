# Weapon Mesh and Skin Production Skill

## Mission

Give every firearm in Operation Bharat its own built form and a set of material skins with fine surface detail. A few boxes, a cylinder barrel, and two shared materials is a blockout. Painting that blockout a new color is not a skin.

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md) before making or approving a weapon. The procedural meshes in [`src/weapons.js`](../../src/weapons.js) and any missing `cfg.glb` are fallbacks. Name them as fallbacks. The match, the ground loot, and the lobby must show the authored weapon when it loads.

## One mesh per weapon

The catalog is rifle (`ar`), shotgun (`sg`), sniper, SMG (`smg`), launcher (`rpg`), and pistol. Each needs a silhouette that a player can name at gameplay distance:

- Rifle: receiver, handguard, barrel and muzzle device, stock, curved or straight magazine, pistol grip, sights.
- Shotgun: tubular magazine or box, long barrel, pump or stock shape that is not the rifle with a fatter box.
- Sniper: long barrel, chassis or wood stock, bolt, and a scope whose glass is a separate material. The scope picture in the HUD stays aligned with this sight.
- SMG: short barrel, compact receiver, vertical or folded stock, long magazine. It must not be a scaled-down rifle.
- Launcher: tube, rear blast area, grip, and sight. It must not be a cylinder with a box under it presented as final.
- Pistol: slide, frame, barrel bushing, magazine base, and sights. It currently has no `glb` path; it still needs a finished mesh.

Model the parts. Do not paint holes, rails, or engravings as flat rectangles on one box. Include fasteners, seams, a muzzle that matches the tracer origin, and a sight line that matches aim. Keep physical length believable in a 1.78 m hand: a rifle is not building-sized, a pistol is not a forearm long.

Separate material zones at minimum: metal (receiver, barrel), polymer or wood (furniture, grip), rubber (pad, grip panels), glass (optic), and a wear or edge response. Use base color, normal, roughness, metallic, and occlusion where the material needs them. Calibrate under the game HDRI, not only a studio light.

## Skins

A skin is a material set on that finished mesh. It is not a new `color` on `gunMetal`.

Ship at least these four sets, and make them readable in the hand and in the lobby:

- **Indian service.** Matte phosphate or parkerized metal, olive or khaki furniture, restrained arsenal marks. This is the default.
- **Arid.** Dust-toned metal, lighter furniture, fine dust in recesses. Wear follows the grip and the muzzle, not a uniform noise overlay.
- **Urban night.** Darker metal, low-sheen polymer, a small practical sight or weapon light emissive. Do not glow the whole gun.
- **Ceremonial.** Cleaner metal and a restrained accent (brass, teak, or enamel) that still looks like a working firearm.

Sockets stay fixed across every skin: muzzle, sight or scope, dominant-hand grip, and off-hand foregrip. Recoil, ADS, tracers, and the actor mount in [`src/actors.js`](../../src/actors.js) keep using those sockets. A skin must not move the muzzle off the gameplay ray or leave the hands holding air.

Ground loot uses the same mesh at world scale, with a readable silhouette on the terrain. The first-person or mounted view uses the same materials, not a second cruder gun.

## Asset research and rights

Prefer creator-authorized GLB/glTF with PBR maps and a license that allows bundling and modification. Record author, source URL, license, changes, and checksum beside the file. Do not bundle ripped game weapons or treat a photo as a texture license.

Useful craft references:

- Poly Haven models and license: https://polyhaven.com/models and https://polyhaven.com/license
- Poly Haven model standards: https://docs.polyhaven.com/en/technical-standards/models
- Khronos glTF: https://www.khronos.org/gltf/

The existing sniper path `/models/rifles/polyhaven/bolt_action_rifle_7_62.gltf` is the sniper asset. The rifle, shotgun, pistol, SMG, and launcher use locally bundled authored GLBs listed in `public/models/rifles/LICENSES.md`. Inspect model scale and hand alignment in engine before calling any weapon final. Do not copy a distinctive commercial firearm's trade dress.

## Implementation boundaries

- Own [`src/weapons.js`](../../src/weapons.js) and [`public/models/rifles/`](../../public/models/rifles/) plus license records. The procedural `buildWeaponMesh` path may remain as a hidden fallback when a GLB is missing. Do not leave that fallback on screen and describe it as the skin.
- Expose, per weapon id, the mesh, the skin id, muzzle and sight offsets, and grip offsets. Default skin is Indian service.
- Coordinate hand alignment with the character skill. Do not retarget the skeleton here. If the mount in `actors.js` must move, report the socket values and the smallest attachment change required.
- Reuse geometries across skin variants. Clone materials per skin. Keep texture sizes honest for a browser: shared atlases where weapons allow, compressed textures, and a cheaper LOD for ground loot in the distance.
- Avoid per-frame allocation when a skin is already applied.

## Acceptance evidence

For each weapon, show gameplay distance and a close view under game lighting, in at least the service skin and one alternate skin. Include a license list, triangle and texture sizes, socket offsets, and the files changed. Run `npm run build`. Confirm loot, the equipped gun, and the lobby preview are the same mesh family. A build does not prove the skin is more than a recolor.
