# Battle Royale terrain PBR library

All five texture families below are from Poly Haven, authored by Rob Tuytel, and released under CC0 1.0. The game consumes the diffuse, OpenGL normal, and roughness maps from version-pinned Cloudinary mirrors. Original source pages are retained here for provenance.

| Region material | Intended terrain regions | Source | Maps used |
|---|---|---|---|
| Dry Ground 01 | Default dry ground / fallback | https://polyhaven.com/a/dry_ground_01 | diffuse, normal GL, roughness |
| Rock Ground 02 | Granite ridges and rocky plateaus | https://polyhaven.com/a/rock_ground_02 | diffuse, normal GL, roughness |
| Dirt Aerial 02 | Scrub, cultivated plains, river basins | https://polyhaven.com/a/dirt_aerial_02 | diffuse, normal GL, roughness |
| Coast Sand 01 | Lake margins and coastal sand bands | https://polyhaven.com/a/coast_sand_01 | diffuse, normal GL, roughness |
| Asphalt 02 | Urban, old-city and industrial ground | https://polyhaven.com/a/asphalt_02 | diffuse, normal GL, roughness |

## Cloudinary delivery

The exact immutable Cloudinary URLs are catalogued in src/maps.js under TERRAIN_PBR_SETS. All 15 diffuse/normal/roughness URLs returned HTTP 200 during the 2027-01-02 asset audit.

## Runtime assignment

assignTerrainMaterialGroups() classifies each terrain quad using terrainRegionAt() and places its two triangles in a matching material group. getBattleRoyaleGroundMaterial() loads the five PBR sets and applies consistent UV tiling, anisotropy, vertex-color tinting, normal strength, and roughness. The 8 km terrain remains one height-field mesh; this does not create separate terrain tiles or claim a photoreal terrain overhaul.

## License

Poly Haven assets are dedicated to the public domain under CC0 1.0. Attribution is not required; source links and creator are recorded for traceability.
