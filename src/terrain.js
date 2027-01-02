import { WORLD_BOUNDS, getCityPlan } from './worldPlan.js';

export { WORLD_BOUNDS };

// Authored basin system for the 8 km square. Lake centers and shore shapes are
// deliberately uneven; the Musi's sampled centerline bends through the urban
// basin instead of repeating circular water props.
export const LAKES = [
  { id: 'hussain-sagar', x: -650, z: 1050, radius: 350, level: -1.8, irregularity: 0.11 },
  { id: 'gandipet', x: -3050, z: -2350, radius: 460, level: -2.4, irregularity: 0.15 },
  { id: 'shamirpet', x: 2730, z: 2860, radius: 275, level: -1.2, irregularity: 0.10 },
  { id: 'osman-sagar', x: -3540, z: 1320, radius: 285, level: -2.1, irregularity: 0.13 },
  { id: 'airport-reservoir', x: 1010, z: -3180, radius: 235, level: -2.7, irregularity: 0.12 }
];

export const MUSI_POINTS = [
  [-4000, -560], [-3400, -470], [-2800, -340], [-2200, -205], [-1600, -75],
  [-1000, 40], [-400, 150], [250, 245], [900, 355], [1500, 475],
  [2100, 595], [2700, 735], [3300, 875], [4000, 1010]
];
export const RIVER = { id: 'musi-river', name: 'Musi River', points: MUSI_POINTS, channelWidth: 54, floodplainWidth: 210, levelAtX: (x) => -3.2 + x * 0.00032 };

export const RIDGES = [
  { id: 'golconda-granite', points: [[-3900, 1780], [-3400, 1430], [-2920, 980], [-2470, 610], [-2030, 390]], width: 410, height: 96 },
  { id: 'keesara-ridge', points: [[1550, 4000], [1850, 3350], [2230, 3020], [2750, 2750], [3320, 2420], [4000, 2150]], width: 530, height: 112 },
  { id: 'shamshabad-escarpment', points: [[-1800, -4000], [-1150, -3480], [-500, -3200], [250, -3250], [920, -3540], [1700, -4000]], width: 470, height: 75 },
  { id: 'east-granite-spur', points: [[2800, -950], [3150, -520], [3450, -50], [3700, 520], [4000, 1080]], width: 360, height: 68 }
];

const CITY_HYDROLOGY = {
  hyderabad: { lakes: LAKES, river: RIVER },
  mumbai: {
    lakes: [
      { id: 'powai-lake', x: 1100, z: 1950, radius: 420, level: 2.1, irregularity: 0.14 },
      { id: 'juhu-shore', x: -1600, z: 2750, radius: 560, level: -0.8, irregularity: 0.2 }
    ],
    river: { id: 'thane-creek', name: 'Thane Creek', points: [[1200, -1900], [1720, -1250], [2160, -480], [2420, 300], [2280, 1150], [1970, 1920], [1570, 2700]], channelWidth: 94, floodplainWidth: 320, levelAtX: () => -0.6 }
  },
  bengaluru: {
    lakes: [
      { id: 'hebbal-lake', x: 650, z: 2650, radius: 390, level: 1.2, irregularity: 0.16 },
      { id: 'ulsoor-lake', x: -200, z: 350, radius: 250, level: 3.8, irregularity: 0.13 },
      { id: 'bellandur-lake', x: 1800, z: -1850, radius: 480, level: -0.4, irregularity: 0.18 },
      { id: 'lalbagh-pond', x: -1050, z: -2200, radius: 110, level: 5, irregularity: 0.08 }
    ],
    river: null
  },
  delhi: {
    lakes: [
      { id: 'sanjay-lake', x: 1900, z: -850, radius: 260, level: -0.8, irregularity: 0.12 },
      { id: 'najafgarh-wetland', x: -3250, z: 600, radius: 390, level: -1.7, irregularity: 0.18 }
    ],
    river: { id: 'yamuna', name: 'Yamuna', points: [[1380, -4000], [1480, -3000], [1330, -2000], [1240, -1000], [1120, 0], [1110, 1200], [1280, 2500], [1410, 4000]], channelWidth: 112, floodplainWidth: 410, levelAtX: () => -0.5 }
  }
};

const CITY_RIDGES = {
  hyderabad: RIDGES,
  mumbai: [
    { id: 'sanjay-gandhi-ridge', points: [[-200, 2150], [150, 2850], [700, 3480], [1450, 4000]], width: 620, height: 80 },
    { id: 'powai-escarpment', points: [[1200, 800], [1380, 1430], [1120, 2100]], width: 360, height: 38 }
  ],
  bengaluru: [
    { id: 'nandi-granite', points: [[-3800, 2350], [-3200, 2700], [-2600, 3000], [-2000, 3210]], width: 620, height: 118 },
    { id: 'south-granite', points: [[-3200, -3000], [-2400, -3300], [-1500, -3500], [-550, -3600]], width: 510, height: 66 }
  ],
  delhi: [
    { id: 'delhi-ridge-north', points: [[-3300, 3700], [-2900, 2500], [-2500, 1450], [-2050, 500]], width: 460, height: 64 },
    { id: 'mehrauli-ridge', points: [[-1850, -100], [-1470, 800], [-1260, 1750], [-1050, 2700], [-790, 3650]], width: 390, height: 52 }
  ]
};

export function getWaterFeatures(cityKey = 'hyderabad') {
  const hydrology = CITY_HYDROLOGY[cityKey] || CITY_HYDROLOGY.hyderabad;
  return { lakes: hydrology.lakes, river: hydrology.river };
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const fract = (v) => v - Math.floor(v);

function hash2(x, z) {
  return fract(Math.sin(x * 127.1 + z * 311.7 + 17.31) * 43758.5453123) * 2 - 1;
}

function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smooth(x - ix), fz = smooth(z - iz);
  const a = mix(hash2(ix, iz), hash2(ix + 1, iz), fx);
  const b = mix(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), fx);
  return mix(a, b, fz);
}

function fbm(x, z) {
  return valueNoise(x, z) * 0.57 + valueNoise(x * 2.03 + 11.4, z * 1.97 - 3.2) * 0.29 + valueNoise(x * 4.1 - 8.5, z * 3.9 + 14.7) * 0.14;
}

function distanceToSegment(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
}

function distanceToLine(x, z, points) {
  let closest = Infinity;
  for (let i = 1; i < points.length; i++) closest = Math.min(closest, distanceToSegment(x, z, points[i - 1], points[i]));
  return closest;
}

function riverSample(x, z, river) {
  if (!river) return { distance: Infinity, level: 0, center: null };
  let best = { distance: Infinity, level: river.levelAtX(x), center: null };
  for (let i = 1; i < river.points.length; i++) {
    const a = river.points[i - 1], b = river.points[i];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
    const cx = a[0] + dx * t, cz = a[1] + dz * t;
    const distance = Math.hypot(x - cx, z - cz);
    if (distance < best.distance) best = { distance, level: mix(river.levelAtX(a[0]), river.levelAtX(b[0]), t), center: [cx, cz] };
  }
  return best;
}

export function riverCenterZ(x, cityKey = 'hyderabad') {
  const river = (CITY_HYDROLOGY[cityKey] || CITY_HYDROLOGY.hyderabad).river;
  if (!river) return null;
  const closest = river.points.reduce((best, point) => Math.abs(point[0] - x) < best.distance ? { point, distance: Math.abs(point[0] - x) } : best,
    { point: river.points[0], distance: Infinity });
  return closest.point[1];
}

export function lakeAt(x, z, cityKey = 'hyderabad') {
  const lakes = (CITY_HYDROLOGY[cityKey] || CITY_HYDROLOGY.hyderabad).lakes;
  return lakes.find((lake) => {
    const angle = Math.atan2(z - lake.z, x - lake.x);
    const edge = lake.radius * (1 + lake.irregularity * (Math.sin(angle * 3 + lake.x) * 0.45 + Math.sin(angle * 5 + lake.z) * 0.35 + Math.sin(angle * 7) * 0.2));
    return Math.hypot(x - lake.x, z - lake.z) <= edge;
  }) || null;
}

export function waterAt(x, z, cityKey = 'hyderabad') {
  const osmWater = osmWaterAt(x, z, cityKey);
  if (osmWater) return osmWater;
  const hydrology = CITY_HYDROLOGY[cityKey] || CITY_HYDROLOGY.hyderabad;
  const lake = lakeAt(x, z, cityKey);
  if (lake) return { type: 'lake', id: lake.id, level: lake.level };
  const river = riverSample(x, z, hydrology.river);
  const localWidth = (hydrology.river?.channelWidth || 0) * (1 + 0.18 * Math.sin((x + z) * 0.0031));
  if (river.distance <= localWidth) return { type: 'river', id: hydrology.river.id, level: river.level };
  return null;
}

function lakeDepression(x, z, lake, landHeight) {
  const angle = Math.atan2(z - lake.z, x - lake.x);
  const radius = Math.hypot(x - lake.x, z - lake.z);
  const edge = lake.radius * (1 + lake.irregularity * (Math.sin(angle * 3 + lake.x) * 0.45 + Math.sin(angle * 5 + lake.z) * 0.35 + Math.sin(angle * 7) * 0.2));
  const shore = edge * 1.55;
  if (radius >= shore) return 0;
  const waterBed = lake.level - 10;
  if (radius <= edge * 0.78) return waterBed - landHeight;
  if (radius <= edge) {
    const bank = mix(waterBed, lake.level - 0.2, smooth((radius - edge * 0.78) / (edge * 0.22)));
    return bank - landHeight;
  }
  const shoreHeight = mix(lake.level - 0.2, landHeight, smooth((radius - edge) / (shore - edge)));
  return shoreHeight - landHeight;
}

export function terrainHeight(x, z, battleRoyale = true, cityKey = 'hyderabad') {
  if (!battleRoyale) return 0.12;
  const city = getCityPlan(cityKey);
  const urbanWeight = city.districts.reduce((w, district) => {
    if (!['urban', 'old-city', 'industrial'].includes(district.terrain)) return w;
    const d = Math.hypot(x - district.center[0], z - district.center[1]);
    return Math.max(w, 1 - smooth((d - district.radius * 0.35) / (district.radius * 1.15)));
  }, 0);

  // Broad plateau undulations, secondary drainages, and a fine rocky grain use
  // different non-periodic noise scales so the map has no tiled sine-wave look.
  const cityElevation = { hyderabad: 19, mumbai: 8, bengaluru: 31, delhi: 14 }[cityKey] ?? 19;
  let h = cityElevation
    + fbm(x / 1850, z / 1720) * 25
    + fbm(x / 760 + 42, z / 890 - 19) * 8
    + fbm(x / 365 - 7, z / 405 + 3) * 2.4;
  // Fine irregular erosion relief replaces the conspicuous repeating wave
  // bands and is kept subtle enough to preserve vehicle/building traversability.
  h += fbm(x / 118 + 7.3, z / 146 - 12.8) * 0.72;

  for (const ridge of CITY_RIDGES[cityKey] || RIDGES) {
    const d = distanceToLine(x, z, ridge.points);
    const shoulder = Math.max(0, 1 - d / (ridge.width * 2.9));
    h += ridge.height * Math.exp(-((d / ridge.width) ** 2)) + shoulder * 12;
  }

  // Deccan landforms use several broad granite massifs rather than a single
  // low-amplitude noise sheet. These overlap existing ridge lines to form
  // readable escarpments, high plateaus, and lower intervening basins.
  if (cityKey === 'hyderabad') {
    const massifs = [
      [-3020, 980, 164, 920, 710],
      [3020, 3190, 142, 880, 720],
      [-1250, -3420, 104, 920, 650],
      [3650, -320, 86, 590, 760]
    ];
    for (const [cx, cz, height, rx, rz] of massifs) {
      const dx = (x - cx) / rx, dz = (z - cz) / rz;
      h += height * Math.exp(-0.5 * (dx * dx + dz * dz));
    }
    h += fbm(x / 1120 + 53, z / 930 - 31) * 18;
  }

  // Slightly soften city blocks without flattening the surrounding basin.
  h -= urbanWeight * Math.max(0, h - 18) * 0.42;

  // The game frame remains local and fictional, while its broad elevation
  // relief comes from a compact SRTM crop centered on the selected Indian city.
  // Hand-authored ridges and drainage provide a controlled gameplay blend.
  const dem = sampleDem(x, z, cityKey);
  if (dem !== null) {
    const base = cityElevation + (dem - DEM_MEAN[cityKey]) * 0.78;
    h = mix(h, base, 0.72);
  }

  // Apply authored hydrology after the DEM blend. Carving before this point
  // lets the DEM refill river beds and lake basins, leaving water surfaces
  // below the ground collision mesh. The channel and basin must win that blend.
  const hydrology = CITY_HYDROLOGY[cityKey] || CITY_HYDROLOGY.hyderabad;
  const river = riverSample(x, z, hydrology.river);
  const riverD = river.distance;
  const riverHalf = (hydrology.river?.channelWidth || 0) * (1 + 0.18 * Math.sin((x + z) * 0.0031));
  const floodplain = hydrology.river?.floodplainWidth || 0;
  if (riverD < riverHalf) {
    const level = river.level;
    const bank = mix(level - 8, level - 0.2, smooth((riverD - riverHalf * 0.78) / (riverHalf * 0.22)));
    h = bank;
  } else if (riverD < floodplain) {
    const level = river.level;
    const bankHeight = level - 0.2;
    h = mix(bankHeight, h, smooth((riverD - riverHalf) / (floodplain - riverHalf)));
  }
  for (const lake of hydrology.lakes) h += lakeDepression(x, z, lake, h);

  // The square gameplay area is an island/region surrounded by water, not the
  // exposed edge of a finite plane. Fade its outer 700 m into a submerged
  // coast so the mesh joins the ocean at sea level on every boundary.
  const edgeDistance = Math.min(
    WORLD_BOUNDS.maxX - x, x - WORLD_BOUNDS.minX,
    WORLD_BOUNDS.maxZ - z, z - WORLD_BOUNDS.minZ
  );
  const coast = smooth(edgeDistance / 700);
  h = -18 + (h + 18) * coast;
  return h;
}

const DEM_MEAN = Object.freeze({ hyderabad: 507.6, mumbai: 12.9, bengaluru: 909.2, delhi: 224.4 });
const demGrids = new Map();
const osmHydrology = new Map();

function sampleDem(x, z, cityKey) {
  const data = demGrids.get(cityKey);
  if (!data) return null;
  const col = THREEClamp((x + 4000) / 8000 * 256, 0, 256);
  const row = THREEClamp((4000 - z) / 8000 * 256, 0, 256);
  const x0 = Math.floor(col), z0 = Math.floor(row);
  const x1 = Math.min(256, x0 + 1), z1 = Math.min(256, z0 + 1);
  const tx = col - x0, tz = row - z0;
  const a = data[z0 * 257 + x0], b = data[z0 * 257 + x1];
  const c = data[z1 * 257 + x0], d = data[z1 * 257 + x1];
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
}

function THREEClamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

export async function loadTerrainElevation(cityKey = 'hyderabad') {
  if (demGrids.has(cityKey) && osmHydrology.has(cityKey)) return true;
  if (!DEM_MEAN[cityKey]) return false;
  try {
    const [response, osmResponse] = await Promise.all([
      fetch(`/terrain-dem/${cityKey}.f32`),
      fetch('/maps/osm-major-roads.json')
    ]);
    if (!response.ok) throw new Error(`SRTM crop request returned ${response.status}`);
    if (!osmResponse.ok) throw new Error(`OSM terrain feature request returned ${osmResponse.status}`);
    const [buffer, osmData] = await Promise.all([response.arrayBuffer(), osmResponse.json()]);
    if (buffer.byteLength !== 257 * 257 * Float32Array.BYTES_PER_ELEMENT) throw new Error('Unexpected SRTM crop size');
    demGrids.set(cityKey, new Float32Array(buffer));
    const waterways = (osmData.waterways || []).filter((item) => item.city === cityKey).map((item) => ({
      ...item,
      bounds: getFeatureBounds(item.points, item.width * 0.5)
    }));
    const waterbodies = (osmData.waterbodies || []).filter((item) => item.city === cityKey).map((item) => ({
      ...item,
      bounds: getFeatureBounds(item.points)
    }));
    osmHydrology.set(cityKey, { waterways, waterbodies });
    return true;
  } catch (error) {
    console.warn(`Could not load local SRTM elevation for ${cityKey}; using the authored terrain fallback.`, error);
    return false;
  }
}

function getFeatureBounds(points, padding = 0) {
  return points.reduce((bounds, point) => ({
    minX: Math.min(bounds.minX, point[0] - padding),
    minZ: Math.min(bounds.minZ, point[1] - padding),
    maxX: Math.max(bounds.maxX, point[0] + padding),
    maxZ: Math.max(bounds.maxZ, point[1] + padding)
  }), { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity });
}

function pointInPolygon(x, z, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i], [xj, zj] = points[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

function distanceToPolyline(x, z, points) {
  let distance = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const dx = bx - ax, dz = bz - az;
    const t = THREEClamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    distance = Math.min(distance, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return distance;
}

function osmWaterAt(x, z, cityKey) {
  const features = osmHydrology.get(cityKey);
  if (!features) return null;
  for (const water of features.waterbodies) {
    const b = water.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon(x, z, water.points)) {
      return { type: water.kind, id: `osm-${water.id}`, level: terrainHeight(x, z, true, cityKey) + 0.06 };
    }
  }
  for (const water of features.waterways) {
    const b = water.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && distanceToPolyline(x, z, water.points) <= water.width * 0.5) {
      return { type: water.kind === 'canal' ? 'canal' : 'river', id: `osm-${water.id}`, level: terrainHeight(x, z, true, cityKey) + 0.06 };
    }
  }
  return null;
}

/** Character/vehicle walking surface: use water level over the submerged bed. */
export function terrainSurfaceHeight(x, z, battleRoyale = true, cityKey = 'hyderabad') {
  const water = battleRoyale ? waterAt(x, z, cityKey) : null;
  return water ? water.level : terrainHeight(x, z, battleRoyale, cityKey);
}

// Simulation supports actors at the water surface; the visible rig sinks into
// deep water so the character does not read as walking on top of it.
export function waterActorSurfaceLift(depth) {
  return Number.isFinite(depth) && depth > 0.8 ? Math.min(1.15, (depth - 0.8) * 0.55) : 0;
}

export function terrainRegionAt(x, z, cityKey = 'hyderabad') {
  const city = getCityPlan(cityKey);
  const water = waterAt(x, z, cityKey);
  if (water) return water.type === 'lake' || water.type === 'reservoir' ? 'lake-margin' : 'river-basin';
  for (const ridge of CITY_RIDGES[cityKey] || RIDGES) {
    if (distanceToLine(x, z, ridge.points) < ridge.width * 1.65) return 'granite-ridge';
  }
  const nearest = city.districts.reduce((best, district) => {
    const d = Math.hypot(x - district.center[0], z - district.center[1]);
    return d < best.d ? { d, district } : best;
  }, { d: Infinity, district: null });
  if (nearest.d < nearest.district.radius * 1.15) return nearest.district.terrain;
  const n = fbm(x / 900, z / 980) + fbm(x / 270 + 15, z / 320 - 28) * 0.18;
  if (n > 0.28) return 'scrub-thicket';
  if (n < -0.26) return 'cultivated-plain';
  return 'rocky-plateau';
}

export function sampleTerrain(x, z, cityKey = 'hyderabad') {
  const water = waterAt(x, z, cityKey);
  return { height: terrainHeight(x, z, true, cityKey), region: terrainRegionAt(x, z, cityKey), water };
}
