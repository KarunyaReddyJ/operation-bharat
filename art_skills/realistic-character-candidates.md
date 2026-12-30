# Reviewed Realistic Character Candidates

These two models were sourced, downloaded as GLB, parsed locally, and mirrored to the project's Cloudinary raw asset namespace. They are **static visual candidates only**: the files contain one mesh, one material and three embedded textures, but no skeleton/skin or animation clips. They must not be silently used as the animated match player. They can be used in static menu/staging/background display only after their appearance is reviewed in the game renderer.

| Model | Source | License | GLB size | Triangles | Bounds (W×H×D) | Materials/textures | Rig/animation | Review status |
|---|---|---|---:|---:|---|---|---|
| Special Forces Soldier | https://mint.gg/free-3d-models/special-forces-soldier | CC0 1.0 | 1,833,908 B | 19,148 | 0.802×1.91×0.429 m | 1 / 3 embedded | Static; no skin, no clips | UNVERIFIED in-game appearance |
| Indian Army Soldier | https://mint.gg/free-3d-models/indian-army-soldier | CC0 1.0 | 1,545,264 B | 18,702 | 0.745×1.90×0.378 m | 1 / 3 embedded | Static; no skin, no clips | UNVERIFIED in-game appearance |

Cloudinary public IDs:
- `operation-bharat/characters/mint-realistic/special-forces-soldier.glb`
- `operation-bharat/characters/mint-realistic/indian-army-soldier.glb`

Cloud delivery URLs (versioned):
- https://res.cloudinary.com/dn9zudir8/raw/upload/v1798647654/operation-bharat/characters/mint-realistic/special-forces-soldier.glb
- https://res.cloudinary.com/dn9zudir8/raw/upload/v1798647664/operation-bharat/characters/mint-realistic/indian-army-soldier.glb

Both downloaded files are mirrored to Cloudinary and source/license/rig caveats are stored in Cloudinary context metadata. Their visual style is described by the publisher as realistic, but this is mid-poly stylized/realistic art, not scanned photorealism; the project art gate still requires actual in-engine close/gameplay views.

**Integration decision:** do not replace the animated operator rig with these static GLBs. Next character gate needs a fully skinned model with compatible skeleton or a tested animation retarget path, then hand-to-weapon grip, foot plant, movement/fire/reload clips, PBR inspection and capture.
