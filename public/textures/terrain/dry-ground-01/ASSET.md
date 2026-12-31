# Dry Ground 01 PBR terrain material

- Source: Poly Haven, https://polyhaven.com/a/dry_ground_01
- Creator: Rob Tuytel
- License: CC0 1.0 (commercial use and modification allowed; attribution optional)
- Maps: 2K diffuse/base color, OpenGL normal, roughness, ambient occlusion
- Cloudinary image public IDs: `operation-bharat/textures/terrain/dry-ground-01/dry_ground_01_diff_2k`, `..._nor_gl_2k`, `..._rough_2k`, `..._ao_2k`
- Runtime delivery: versioned Cloudinary CDN URLs in `src/maps.js`; AO is stored for later use but not currently bound to terrain material
- Texture repeat: 420 across the 8 km terrain plane (~19 m/tile on a 4 m source tile)
- Purpose: improve close-range terrain grain/relief and reduce stretched, soft dirt appearance
