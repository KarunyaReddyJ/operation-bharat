# Visible Model Inventory

Use this file with the family-specific skill and each model folder's license record. All dimensions are metres unless noted. Imported models are presentation only; game rules and simulation remain code-owned.

| Family | Bundled asset and current use | Source/license | Current gap |
|---|---|---|---|
| Characters | Rocketbox Military Male/Female low GLB, loaded by `src/actors.js` | Rocketbox terms in `characters/rocketbox/LICENSE-ROCKETBOX.md` | UAL rig retarget now has exact target-to-source mapping; runtime gait/weapon grip still requires browser evidence. Models remain marked low baseline. |
| Buildings | Seven Mint Indian houses, shop, station, apartment, and haveli in `buildings/mint-cc0/`; exteriors are modelled, interiors/collision are code | Mint CC0; see `buildings/README.txt` | Inspect apertures, texture quality, and exterior/interior seam in-game. |
| Roads | OSM motorway, trunk, and primary road corridors are locally bundled as transformed data and rendered as terrain-following ribbons; gameplay connectors and bridges remain code-built | OSM ODbL 1.0 in `maps/LICENSES.md`; original route geometry is code | OSM lines are simplified and the visual road surface still needs runtime close-range review. |
| Vehicles | Mint cargo transport plane, Tevy six-wheel rover LOD0/1/2, and Mint Military Utility 4x4; covered car is static scenery | See `vehicles/LICENSES.md`; covered car source is in its GLTF folder | Utility truck is static geometry moved by code and has approximate driver/holster sockets. Verify scale, sockets, and collision at runtime; wheel animation is not provided by this asset. |
| Weapons | Tevy assault rifle, pump shotgun, and service pistol; 3DAssets.dev suppressed SMG and shoulder launcher; Poly Haven bolt-action sniper | CC0 new assets: `rifles/LICENSES.md`; sniper: `rifles/polyhaven/` | Inspect orientation, hand sockets, muzzle alignment, material zones, and player/loot parity in-game. |
| Terrain / materials | Four compact 30 m SRTM elevation crops blended with authored gameplay landforms; imported OSM water features feed water rendering and surface queries; Poly Haven aerial grass-rock and rocky terrain texture sets | SRTM public-domain source notes in `terrain-dem/README.md`; OSM ODbL in `maps/LICENSES.md`; Poly Haven CC0 in `textures/README.txt` | Water level is sampled from terrain because OSM line/polygon geometry does not provide elevations. Inspect banks, regional material transitions, and terrain/road contact in-game. |

Do not treat this inventory as a realism pass. Mark visual fidelity `UNVERIFIED` until the browser review records gameplay-distance and close views under the actual lighting.
