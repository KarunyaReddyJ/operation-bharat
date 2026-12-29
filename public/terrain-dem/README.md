# Local elevation crops

The four `*.f32` files are 257 × 257 little-endian float crops sampled from NASA SRTM 1 arc-second HGT tiles, approximately 30 m per sample. Each covers the game's 8 km × 8 km local map around its corresponding Indian city center. The source tiles are public-domain USGS/NASA SRTM elevation data; this project keeps compact resampled crops, not the full source tiles.

| File | Source HGT tile | Crop center | Sampled elevation range |
|---|---|---|---|
| `hyderabad.f32` | `N17E078` | 17.3850 N, 78.4867 E | 470–564 m |
| `mumbai.f32` | `N19E072` | 19.0760 N, 72.8777 E | −26–196 m |
| `bengaluru.f32` | `N12E077` | 12.9716 N, 77.5946 E | 865–947 m |
| `delhi.f32` | `N28E077` | 28.6139 N, 77.2090 E | 198–279 m |

The crop values are blended with authored gameplay landforms in `src/terrain.js`. The local OSM major-road, waterway, and water-body network is bundled in `public/maps/osm-major-roads.json`; OSM data licensing and attribution are in `public/maps/LICENSES.md`. Existing authored water features remain as gameplay additions.

Source: [NASA SRTM 1 arc-second global dataset](https://data.nasa.gov/dataset/shuttle-radar-topography-mission-1-arc-second-global). SRTM is a digital surface model, so buildings and vegetation can affect samples.
