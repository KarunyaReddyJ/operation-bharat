Building asset provenance and license
=====================================

The seven files in mint-cc0/ are original GLB downloads from Mint (mint.gg).
The model pages identify these assets as CC0. No attribution is required by
CC0; this note records provenance and the source page used for each file.

indian-house.glb
  https://mint.gg/free-3d-models/indian-house
indian-village-house.glb
  https://mint.gg/free-3d-models/indian-village-house
indian-haveli-mansion.glb
  https://mint.gg/free-3d-models/indian-haveli-mansion
indian-apartment-building.glb
  https://mint.gg/free-3d-indian-architecture-models
indian-market-shop-row.glb
  https://mint.gg/free-3d-models/collection/architectural-buildings-and-facades/realistic
indian-kirana-grocery-shop.glb
  https://mint.gg/free-3d-models/indian-kirana-grocery-shop
indian-railway-station.glb
  https://mint.gg/free-3d-models/indian-railway-station

These GLBs contain one mesh, one material and three embedded textures each.
They are used as textured exterior art. Their source pages do not establish
game-ready collision, floor heights or accessible interiors. src/buildings.js
supplies gameplay collision and an accessible procedural interior shell; it
switches to that shell while the entry is open/inside. The shell dimensions are
derived from each imported model's measured bounding box and catalog story
count. Interior visual placement and exact entrance alignment still need an
in-browser gameplay review.
