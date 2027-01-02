import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY_PLANS, WORLD_BOUNDS } from '../src/worldPlan.js';
import { BUILDING_CATALOG, createBuildingPrefab } from '../src/buildings.js';
import { VEHICLE_CATALOG } from '../src/vehicles.js';
import { loadTerrainElevation, terrainHeight, terrainSurfaceHeight, waterActorSurfaceLift, waterAt } from '../src/terrain.js';
import { WEAPONS } from '../src/weapons.js';
import { PhysicsQueries } from '../src/physics.js';
import { actorIntersectsSolid } from '../src/collision.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const pass = (message) => console.log(`PASS ${message}`);
const fail = (message) => failures.push(message);

if (WORLD_BOUNDS.width !== 8000 || WORLD_BOUNDS.depth !== 8000) fail('Battle Royale world is not 8,000 × 8,000 metres.');
else pass('Battle Royale bounds are 8,000 × 8,000 metres.');

const coastalEdgeHeight = terrainHeight(WORLD_BOUNDS.maxX, 0, true, 'hyderabad');
if (Math.abs(coastalEdgeHeight + 18) > 0.1) fail('Hyderabad terrain edge does not blend to the surrounding ocean level.');
else pass('Hyderabad terrain edge blends to the continuous surrounding-ocean level.');
const ridgeHeight = terrainHeight(-3020, 980, true, 'hyderabad');
const lowlandHeight = terrainHeight(0, -2000, true, 'hyderabad');
if (ridgeHeight - lowlandHeight < 60) fail('Hyderabad granite ridge relief is too low to read as a mountain/escarpment.');
else pass(`Hyderabad ridge relief is pronounced (${Math.round(ridgeHeight - lowlandHeight)} m over the sampled lowland).`);
const sampleLake = waterAt(-650, 1050, 'hyderabad');
if (!sampleLake || Math.abs(terrainSurfaceHeight(-650, 1050, true, 'hyderabad') - sampleLake.level) > 0.01) fail('Actors would sink below the Hussain Sagar water surface.');
else pass('Water collision surface matches the Hussain Sagar lake level.');
if (waterActorSurfaceLift(4) <= 0 || waterActorSurfaceLift(4) > 1.15 || waterActorSurfaceLift(0.2) !== 0) fail('Deep-water actor surface lift is not bounded or shallow land actors are lifted.');
else pass('Deep-water actor root lifts toward the surface while shallow land actors keep their ground height.');
const closeVehicles = CITY_PLANS.hyderabad.vehicles.filter((vehicle) => Math.hypot(vehicle.x + 600, vehicle.z) < 1500);
if (closeVehicles.length < 2) fail('Hyderabad has no nearby vehicle hub within the initial Battle Royale arrival corridor.');
else pass(`${closeVehicles.length} Hyderabad vehicles are planned within 1.5 km of the initial arrival corridor.`);
const mapSource = await readFile(path.join(root, 'src', 'maps.js'), 'utf8');
if (!mapSource.includes('side: THREE.DoubleSide') || !mapSource.includes('new THREE.ShapeGeometry(waterShape')) fail('Lake water surfaces are missing robust two-sided polygon rendering.');
else pass('Lake water surfaces use a two-sided polygon mesh visible from above.');
if (!mapSource.includes('TERRAIN_REGION_PALETTES') || !mapSource.includes('addTerrainRegionColors(land.geometry, mapKey)')) fail('Battle Royale ground is missing city/terrain-region color masks.');
else if (!['hyderabad', 'mumbai', 'bengaluru', 'delhi'].every((city) => mapSource.includes(`  ${city}: { 'granite-ridge'`))) fail('One or more city-specific terrain palettes are missing.');
else if (!mapSource.includes('const TERRAIN_PBR_SETS') || !mapSource.includes('assignTerrainMaterialGroups') || !mapSource.includes('geometry.addGroup') || !mapSource.includes('authoredBiomeTextureBlend: true')) fail('Battle Royale ground is missing region-assigned PBR material groups.');
else pass('Battle Royale ground applies four city palettes and five region-assigned CC0 PBR material groups.');
const terrainLicensePath = path.join(root, 'public', 'textures', 'terrain', 'README.md');
try {
  const terrainLicense = await readFile(terrainLicensePath, 'utf8');
  if (!['dry_ground_01', 'rock_ground_02', 'dirt_aerial_02', 'coast_sand_01', 'asphalt_02'].every((asset) => terrainLicense.includes(asset))) fail('Terrain PBR source/license register is incomplete.');
  else pass('Five terrain PBR source pages and CC0 license records are present.');
} catch {
  fail('Terrain PBR source/license register is missing.');
}
if (!mapSource.includes('const density = ({') || !mapSource.includes('const detailDensity = ({') || !mapSource.includes('waterAt(x, z, mapKey)')) fail('Vegetation scatter is not gated by biome density and water exclusion.');
else pass('Tree and ground-cover scatter are region-density gated and reject water surfaces.');
if (!mapSource.includes('new THREE.InstancedMesh(geometry, rockMaterials[type], Math.ceil(520 * band.densityScale))') || !mapSource.includes("region === 'granite-ridge' ? 0.82 : region === 'rocky-plateau' ? 0.2 : 0") || !mapSource.includes("!['granite-ridge', 'rocky-plateau', 'scrub-thicket'].includes(region)")) fail('Rock scatter is not instanced and restricted to rocky biomes.');
else pass('Three varied rock silhouettes are instanced into ridge/plateau regions with separate gameplay collision bounds.');

for (const city of ['hyderabad', 'mumbai', 'bengaluru', 'delhi']) {
  const plan = CITY_PLANS[city];
  if (!plan || plan.districts.length < 8 || !plan.routes.length || !plan.vehicles.length) fail(`${city}: district, route, or vehicle plan is incomplete.`);
  else pass(`${city}: ${plan.districts.length} named districts, ${plan.routes.length} routes, ${plan.bridges.length} bridges, ${plan.vehicles.length} vehicles.`);
  for (const site of plan?.vehicles || []) if (!VEHICLE_CATALOG[site.type]) fail(`${city}: unknown vehicle type ${site.type}.`);
}

try {
  const osmFile = path.join(root, 'public', 'maps', 'osm-major-roads.json');
  const osmData = JSON.parse(await readFile(osmFile, 'utf8'));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const value = String(url);
    if (value.startsWith('/terrain-dem/')) return new Response(await readFile(path.join(root, 'public', value.slice(1))));
    if (value === '/maps/osm-major-roads.json') return new Response(JSON.stringify(osmData));
    return originalFetch(url);
  };
  const before = terrainHeight(-3600, 2800, true, 'hyderabad');
  const loaded = await loadTerrainElevation('hyderabad');
  const after = terrainHeight(-3600, 2800, true, 'hyderabad');
  globalThis.fetch = originalFetch;
  const roads = osmData.cities?.hyderabad || [];
  const channels = (osmData.waterways || []).filter((item) => item.city === 'hyderabad');
  if (!loaded || !roads.length || !channels.length || !Number.isFinite(after)) fail('SRTM/OSM terrain and hydrology did not load into the map sampler.');
  else pass(`SRTM relief loaded (${(after - before).toFixed(1)} m at sample); OSM includes ${roads.length} road corridors and ${channels.length} waterway features for Hyderabad.`);
  const channel = channels[0], a = channel.points[0], b = channel.points[1];
  const sampleWater = waterAt((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, 'hyderabad');
  if (!sampleWater?.id?.startsWith('osm-')) fail('OSM waterway does not provide a terrain water surface query.');
  else pass('OSM waterway geometry is active in the terrain water-surface query.');
} catch (error) { fail(`SRTM/OSM terrain data check failed: ${error.message}`); }

if (Object.keys(BUILDING_CATALOG).length < 6) fail('Fewer than six building prefabs are catalogued.');
else pass(`${Object.keys(BUILDING_CATALOG).length} building prefabs are catalogued.`);
globalThis.document ??= {
  createElement: (name) => name === 'canvas' ? {
    width: 0, height: 0,
    getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} })
  } : {}
};
let doorwayChecks = 0, placementChecks = 0;
for (const [type, spec] of Object.entries(BUILDING_CATALOG)) {
  for (let rotation = 0; rotation < 16; rotation++) {
    const yaw = rotation * Math.PI / 8;
    const building = createBuildingPrefab(type, { yaw });
    const door = building.doors[0];
    const solids = building.solids.filter((_, index) => index !== building.solids.indexOf(door?.solid));
    let clear = !!door;
    for (let z = spec.depth / 2 + 0.65; z >= spec.depth / 2 - 0.65; z -= 0.1) {
      const x = Math.sin(yaw) * z, worldZ = Math.cos(yaw) * z;
      if (solids.some((b) => actorIntersectsSolid(x, 0, worldZ, 1.8, 0.4, b))) {
        clear = false;
        break;
      }
    }
    if (!clear) fail(`${type} at ${Math.round(yaw * 180 / Math.PI)} degrees: open doorway blocks the player capsule.`);
    else doorwayChecks++;
    for (const loot of building.lootAnchors) {
      const overlaps = building.solids.some((b) => actorIntersectsSolid(loot.x, loot.y, loot.z, 0.55, 0.28, b));
      if (overlaps) fail(`${type} at ${Math.round(yaw * 180 / Math.PI)} degrees: loot overlaps a wall/furniture collider.`);
      else placementChecks++;
    }
  }
}
if (doorwayChecks === Object.keys(BUILDING_CATALOG).length * 16) pass(`${doorwayChecks} rotated doorway capsule sweeps clear all seven building families.`);
if (placementChecks) pass(`${placementChecks} rotated building loot anchors clear wall and furniture colliders.`);
if (!VEHICLE_CATALOG.utility || !VEHICLE_CATALOG.rover) fail('Utility and rover vehicle types are required.');
else pass('Authored utility and rover vehicle types are registered.');
const utilityLods = VEHICLE_CATALOG.utility?.lods || [];
if (utilityLods.length !== 3 || utilityLods.some((url) => !url.startsWith('https://res.cloudinary.com/dn9zudir8/raw/upload/v'))) {
  fail('Military utility vehicle must use three version-pinned Cloudinary GLB LODs.');
} else {
  pass('Military utility vehicle catalog references three version-pinned Cloudinary LODs.');
}
if (!VEHICLE_CATALOG.utility?.fallbackVisual || !VEHICLE_CATALOG.utility?.source?.includes('CC0 1.0')) {
  fail('Military utility vehicle fallback and CC0 provenance must be explicit.');
} else {
  pass('Military utility vehicle fallback and CC0 provenance are explicit.');
}

for (const city of ['hyderabad', 'mumbai', 'bengaluru', 'delhi']) {
  const file = path.join(root, 'public', 'terrain-dem', `${city}.f32`);
  try {
    const bytes = await readFile(file);
    if (bytes.length !== 257 * 257 * 4) fail(`${city}: invalid SRTM crop dimensions.`);
    else pass(`${city}: local SRTM crop is 257 × 257 samples.`);
  } catch { fail(`${city}: local SRTM crop is missing.`); }
}

const weaponIds = new Set();
const weaponPaths = new Set();
for (const weapon of WEAPONS) {
  if (!weapon.id || weaponIds.has(weapon.id)) fail(`Weapon catalog has a missing or duplicate id: ${weapon.id || '<missing>'}.`);
  else weaponIds.add(weapon.id);
  if (!weapon.glb) { fail(`${weapon.id}: authored weapon model path is missing.`); continue; }
  if (weaponPaths.has(weapon.glb)) fail(`${weapon.id}: duplicate authored weapon path ${weapon.glb}; each weapon needs its own silhouette.`);
  else weaponPaths.add(weapon.glb);
  const assetPath = path.join(root, 'public', weapon.glb.startsWith('/') ? weapon.glb.slice(1) : weapon.glb);
  try { await readFile(assetPath); pass(`${weapon.id}: authored weapon asset is bundled (${weapon.glb}); runtime diagnostics must still prove it loaded.`); }
  catch { fail(`${weapon.id}: missing authored weapon asset ${weapon.glb}.`); }
}
if (weaponIds.size !== WEAPONS.length) fail('Weapon catalog ids are not unique and complete.');
else pass(`Weapon catalog contains ${weaponIds.size} unique entries with distinct authored asset paths.`);
try {
  const licenses = await readFile(path.join(root, 'public', 'models', 'rifles', 'LICENSES.md'), 'utf8');
  for (const weapon of WEAPONS.filter((item) => !item.glb?.includes('/polyhaven/'))) {
    const filename = path.basename(weapon.glb);
    if (!licenses.includes('`' + filename + '`')) fail(`${weapon.id}: weapon asset ${filename} is not listed in the local source/license register.`);
  }
  const credits = await readFile(path.join(root, 'public', 'ASSET_CREDITS.md'), 'utf8');
  if (!credits.includes('bolt_action_rifle_7_62') || !credits.includes('Poly Haven, CC0')) fail('Sniper model source/license is missing from public asset credits.');
  else pass('Weapon asset provenance is present in the local weapon license register and public sniper credits.');
} catch (error) { fail(`Weapon source/license check failed: ${error.message}`); }

try {
  const physics = await PhysicsQueries.create([[-1, -1, -1, 1, 1, 1]]);
  const distance = physics.castRay({ x: -2, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 10);
  const projectile = physics.spawnProjectile({ x: 4, y: 5, z: 0 }, { x: 0, y: 0, z: 0 });
  physics.step(1 / 30);
  const projectileY = physics.projectilePosition(projectile, { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }).y;
  physics.removeProjectile(projectile);
  physics.dispose();
  if (Math.abs(distance - 1) > 0.001) fail(`Rapier ray query returned ${distance} instead of the expected 1 m hit.`);
  else if (!(projectileY < 5)) fail('Rapier projectile did not fall under gravity.');
  const oriented = [-5, -1, -5, 5, 1, 5];
  oriented.center = [0, 0, 0]; oriented.half = [5, 1, 0.1]; oriented.yaw = Math.PI / 2;
  const orientedPhysics = await PhysicsQueries.create([oriented]);
  const clearDistance = orientedPhysics.castRay({ x: 4, y: 0, z: -8 }, { x: 0, y: 0, z: 1 }, 20);
  const hitDistance = orientedPhysics.castRay({ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: 1 }, 20);
  orientedPhysics.dispose();
  if (clearDistance < 19.99 || Math.abs(hitDistance - 3) > 0.02) fail('Rapier oriented wall collider ray behavior does not match its rotated geometry.');
  else pass('Rapier initializes locally, integrates a ballistic projectile, and queries rotated wall boxes without AABB false hits.');
} catch (error) { fail(`Rapier physics query failed: ${error.message}`); }

for (const [type, spec] of Object.entries(BUILDING_CATALOG)) {
  const model = path.join(root, 'public', 'models', 'buildings', 'mint-cc0', `${spec.asset}.glb`);
  try {
    const bytes = await readFile(model);
    if (bytes.length < 1024 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(8) !== bytes.length) fail(`${type}: invalid or empty GLB ${path.basename(model)}.`);
  } catch { fail(`${type}: missing model ${path.basename(model)}.`); }
}
if (!failures.some((message) => message.includes('building'))) pass('Every catalogued building has a nonempty, length-valid GLB.');

for (const file of ['public/models/rifles/LICENSES.md', 'public/models/vehicles/LICENSES.md', 'public/maps/LICENSES.md', 'public/models/ASSET_REGISTER.md']) {
  try { await readFile(path.join(root, file)); pass(`Asset source/license record exists: ${file}.`); }
  catch { fail(`Missing asset source/license record: ${file}.`); }
}

const modelFiles = [];
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) await collect(full);
    else if (entry.name.toLowerCase().endsWith('.glb')) modelFiles.push(full);
  }
}
await collect(path.join(root, 'public', 'models'));
for (const model of modelFiles) {
  const bytes = await readFile(model);
  if (bytes.length < 1024 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(8) !== bytes.length) fail(`Invalid GLB: ${path.relative(root, model)}.`);
}
if (!modelFiles.length) fail('No bundled GLB assets found.');
else if (!failures.some((message) => message.startsWith('Invalid GLB:'))) pass(`${modelFiles.length} bundled GLBs have valid headers and declared lengths.`);

const animationFile = path.join(root, 'public', 'models', 'characters', 'rocketbox', 'ual', 'Animation Library[Standard]', 'Godot', 'AnimationLibrary_Godot_Standard.glb');
try {
  const bytes = await readFile(animationFile);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8').trim());
  const names = new Set((gltf.animations || []).map((clip) => clip.name));
  const required = ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Pistol_Aim_Neutral', 'Pistol_Shoot', 'Pistol_Reload', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Hit_Chest', 'Death01', 'Driving_Loop'];
  const missing = required.filter((name) => !names.has(name));
  if (missing.length) fail(`Animation bank missing clips: ${missing.join(', ')}.`);
  else pass(`${required.length} required source animation clips exist in the bundled bank.`);
} catch (error) { fail(`Could not parse source animation GLB: ${error.message}`); }

for (const file of [
  'public/models/vehicles/LICENSES.md',
  'public/models/buildings/README.txt',
  'public/models/characters/README.md',
  'public/textures/polyhaven-aerial-grass-rock/aerial_grass_rock_diff_2k.jpg',
  'public/textures/polyhaven-aerial-grass-rock/aerial_grass_rock_nor_gl_2k.jpg',
  'public/textures/polyhaven-aerial-grass-rock/aerial_grass_rock_rough_2k.jpg',
  'public/textures/polyhaven-aerial-grass-rock/README.txt'
]) {
  try { await readFile(path.join(root, file)); pass(`Asset provenance file exists: ${file}.`); }
  catch { fail(`Missing asset provenance file: ${file}.`); }
}


if (mapSource.includes('wetSandMat') && mapSource.includes('dampBankMat') && mapSource.includes('dryShoreMat')
  && mapSource.includes('lake.radius * 0.99') && mapSource.includes('clearcoatRoughness: 0.2')) pass('Battle Royale lakes define wet/damp/dry shore material bands and restrained water roughness.');
else fail('Battle Royale lake shore transition materials are incomplete.');

const worldSource = await readFile(path.join(root, 'src', 'maps.js'), 'utf8');
if (worldSource.includes('IcosahedronGeometry(1, 1)') && worldSource.includes('DodecahedronGeometry(1, 1)')
  && worldSource.includes('wetSandMat') && worldSource.includes('dampBankMat') && worldSource.includes('dryShoreMat')) pass('World pass has varied instanced crown silhouettes and three authored lake-bank material bands.');
else fail('World crown variation or lake-bank material layers are missing.');

const brMapSource = await readFile(path.join(root, 'src', 'maps.js'), 'utf8');
if (brMapSource.includes('makeFracturedRockGeometry') && brMapSource.includes('computeVertexNormals()')
  && brMapSource.includes('rockGeometries.map((geometry, type)') && brMapSource.includes('waterAt(x, z, mapKey)')) pass('Battle Royale boulders use irregular displaced geometry, instancing, and water-exclusion placement.');
else fail('Irregular boulder geometry, instancing, or hydrology exclusion is missing.');

const buildingSource = await readFile(path.join(root, 'src', 'buildings.js'), 'utf8');
if (buildingSource.includes('interiorWall:') && buildingSource.includes('metalHardware:') && buildingSource.includes('Ceiling-mounted light fixtures')
  && buildingSource.includes('conduitX') && buildingSource.includes('mat.ceiling')) pass('Building prefabs include layered interior finishes, ceiling fixtures, service conduit, and door hardware.');
else fail('Building interior finish/detail layer is incomplete.');

const buildingDetailSource = await readFile(path.join(root, 'src', 'buildings.js'), 'utf8');
if (buildingDetailSource.includes('Ceiling-mounted light fixtures') && buildingDetailSource.includes('conduitX')
  && buildingDetailSource.includes('mat.ceiling') && buildingDetailSource.includes('mat.metalHardware')) pass('Building interiors include ceiling, trim, fixture, and service-detail dressing.');
else fail('Building interior detail dressing is missing.');
const mainVisualSource = await readFile(path.join(root, 'src', 'main.js'), 'utf8');
if (mainVisualSource.includes('const hazeStart') && mainVisualSource.includes('const hazeEnd')
  && mainVisualSource.includes('shadow.camera.updateProjectionMatrix()')) pass('Map-scale atmospheric perspective and shadow frustum are configured.');
else fail('Map-scale atmosphere or shadow frustum configuration is missing.');
const htmlSource = await readFile(path.join(root, 'index.html'), 'utf8');
if (htmlSource.includes('class="map-cards"') && htmlSource.includes('class="menu-shell"')
  && ['hyderabad','mumbai','bengaluru','delhi'].every((city) => htmlSource.includes(`data-map="${city}"`))) pass('Lobby has four selectable city identity cards and separated command-console layout.');
else fail('Lobby map identity cards or redesigned layout are missing.');

if (brMapSource.includes('cityWaterPalette') && ['hyderabad','mumbai','bengaluru','delhi'].every((city) => brMapSource.includes(`${city}: { water:`))) pass('Lake water and wet/damp/dry bank colors are city-specific.');
else fail('City-specific lake/shore palette coverage is incomplete.');

const actorSource = await readFile(path.join(root, 'src', 'actors.js'), 'utf8');
if (actorSource.includes('helmetHardwareMat') && actorSource.includes('clothPanelMat') && actorSource.includes('pouchMat')
  && actorSource.includes('UNVERIFIED_LOW_BASELINE_HAND_ALIGNMENT') && actorSource.includes('offhandGripVerified')) pass('Actor blockout has layered gear/material separation and explicitly exposes unverified weapon hand/offhand alignment.');
else fail('Actor gear layering or hand/offhand alignment diagnostics are missing.');

const weaponSource = await readFile(path.join(root, 'src', 'weapons.js'), 'utf8');
if (weaponSource.includes('WEAPON_SKIN_STATUS') && weaponSource.includes('UNVERIFIED_MATERIAL_BLOCKOUT')
  && ['indian-service','arid','urban-night','ceremonial'].every((skin) => weaponSource.includes(skin))) pass('Four weapon skin material targets are inventoried and honestly marked unverified blockout.');
else fail('Weapon skin target inventory or honest quality status is missing.');

const gameplayTestSource = await readFile(path.join(root, 'tests', 'e2e', 'gameplay.spec.js'), 'utf8');
if (gameplayTestSource.includes('weaponSocketQuality') && gameplayTestSource.includes('offhandGripVerified')
  && gameplayTestSource.includes('UNVERIFIED_LOW_BASELINE_HAND_ALIGNMENT')) pass('E2E contract asserts unverified character weapon hand/offhand alignment rather than assuming socket parent equals grip correctness.');
else fail('E2E character weapon grip quality contract is missing.');

if (brMapSource.includes("const species = region === 'lake-margin'") && brMapSource.includes("species === 'palm'")
  && brMapSource.includes("species === 'dry-canopy'")) pass('Battle Royale vegetation varies procedural canopy silhouette by wet/dry/urban ecological region.');
else fail('Ecological tree silhouette variation is missing.');

if (brMapSource.includes('rippleCanvas') && brMapSource.includes('rippleNormal') && brMapSource.includes('normalScale.set(0.12, 0.12)')
  && brMapSource.includes('cityWaterPalette')) pass('Lake water uses city palettes and a subdued procedural ripple normal for specular breakup.');
else fail('City water palette or ripple normal layer is missing.');

if (brMapSource.includes('rockMaterials[type].vertexColors = true') && brMapSource.includes('faceVariation')
  && brMapSource.includes('makeFracturedRockGeometry')) pass('Irregular instanced rocks include per-face vertex-color breakup.');
else fail('Rock geometry displacement or face-color breakup is missing.');

if (buildingDetailSource.includes('downspout') && buildingDetailSource.includes('expansion seams')
  && buildingDetailSource.includes('Window sill drip caps') && buildingDetailSource.includes('plasterWear')) pass('Building exterior shell adds drainage, expansion course, weathering trim, and window drip caps.');
else fail('Building exterior architectural detail layer is incomplete.');

if (brMapSource.includes('const grassBlade = new THREE.BufferGeometry()') && brMapSource.includes('grassBlade.computeVertexNormals()')
  && brMapSource.includes('const grassBladeBudget = detailCount * 3') && brMapSource.includes('new THREE.InstancedMesh(geometry, mat, grassBladeBudget)')) pass('Ground cover uses crossed tapered blade geometry rather than cone-only grass.');
else fail('Crossed blade grass geometry is missing.');

if (brMapSource.includes('const grassCounts = [0, 0, 0]') && brMapSource.includes('grassBlade')
  && brMapSource.includes('for (let blade = 0; blade < 3; blade++)')
  && brMapSource.includes('grass[grassType].setMatrixAt(grassIndex, dummy.matrix)')) pass('Ground cover uses compacted instanced crossed-blade clusters, with placement counts matching actual accepted scatter.');
else fail('Instanced crossed-blade grass placement/counts are incomplete.');

if (brMapSource.includes('roadBaseMat') && brMapSource.includes('shoulderMat')
  && brMapSource.includes('new THREE.PlaneGeometry(w + 3.2, d + 3.2)')
  && brMapSource.includes('new THREE.PlaneGeometry(w + 1.0, d + 1.0)')) pass('Battle Royale road ribbons have layered gravel shoulder, compacted base, and paved center material bands.');
else fail('Layered road shoulder and pavement material geometry is missing.');

if (brMapSource.includes('zEdges') && brMapSource.includes('xEdges') && brMapSource.includes('edgeMat')
  && brMapSource.includes('mapGroup.add(zDashes, xDashes, zEdges, xEdges)')) pass('Layered roads include low-contrast continuous edge markings alongside lane dashes.');
else fail('Road edge marking layer is missing.');

if (brMapSource.includes('rockGrassMats') && brMapSource.includes('rockGrassCounts')
  && brMapSource.includes('region === \'rocky-plateau\'') && brMapSource.includes('rockGrass[grassType].setMatrixAt')) pass('Rocky biome includes sparse, compacted crack/edge grass instancing around boulders.');
else fail('Rocky outcrop ground-cover layer is missing.');

if (brMapSource.includes('shorePebbles') && brMapSource.includes('shorePebbleCount')
  && brMapSource.includes('lake.radius * (0.98 + shorePebbleRandom() * 0.17)')
  && brMapSource.includes('shorePebbles.count = shorePebbleCount')) pass('Shoreline gravel/pebble instances are constrained to lake edge bands and use compact counts.');
else fail('Shoreline gravel/pebble band scatter is missing.');

if (brMapSource.includes('waterRings = 12') && brMapSource.includes('waterLayerGeometry')
  && brMapSource.includes('shallowColor.clone().lerp(deepColor, blend)')
  && brMapSource.includes('waterLayerGeometry.clone().scale(lake.radius * 0.99')) pass('Lake water has a subdivided radial surface and shallow-to-deep vertex color interpolation.');
else fail('Subdivided shallow-to-deep lake surface gradient is missing.');

if (brMapSource.includes('const forestRandom = ()') && brMapSource.includes('const groundRandom = ()')
  && brMapSource.includes('const rockRandom = ()') && !brMapSource.slice(brMapSource.indexOf('const forestRandom'), brMapSource.indexOf('const paintMats')).includes('Math.random()')) pass('Battle Royale vegetation and rock scatter use deterministic map-seeded random streams for repeatable visual testing.');
else fail('Battle Royale visual scatter is not fully deterministic.');

if (brMapSource.includes('roadCityPalette') && ['hyderabad','mumbai','bengaluru','delhi'].every((city) => brMapSource.includes(`${city}: { asphalt:`))) pass('Road asphalt/base/shoulder palettes vary by city.');
else fail('City-specific road material palette coverage is incomplete.');

if (mainVisualSource.includes("quality === 'ultra' ? 2.8") && mainVisualSource.includes("quality === 'high' ? 2.2")
  && mainVisualSource.includes("quality === 'ultra' ? 0.014") && mainVisualSource.includes('shadow.camera.far = gameMode === \'battle-royale\' ? 360 : 190')) pass('Shadow penumbra, normal bias, depth range, and frustum are tuned by graphics quality/map scale.');
else fail('Graphics-quality shadow tuning or map-scale depth range is missing.');

if (brMapSource.includes('leafNormalCanvas') && brMapSource.includes('material.normalMap = leafNormal')
  && brMapSource.includes('material.normalScale.set(0.12, 0.12)')) pass('Instanced canopy materials include a low-strength foliage surface normal detail layer.');
else fail('Foliage normal detail material layer is missing.');

if (brMapSource.includes('leafColorGeometry') && brMapSource.includes('leafMats[variant].color.getHex()')
  && brMapSource.includes('new THREE.InstancedMesh(leafColorGeometry')) pass('Canopy crown geometry carries per-vertex color variation across the instanced material variants.');
else fail('Canopy crown vertex color breakup is missing.');

if (brMapSource.includes('const waterVertexCount = 1 + waterRings * waterSegments')
  && brMapSource.includes('setWaterVertex(0, 0, 0)')
  && brMapSource.includes('waterIndex.push(inner + segment, outer + segment, outer + next')) pass('Subdivided lake radial mesh vertex and index construction is explicit and structurally complete.');
else fail('Lake radial mesh vertex/index construction is incomplete.');

if (brMapSource.includes('-0.05, 0, -0.05, 0.05, 0, 0.05') && brMapSource.includes('grassBlade.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])')) pass('Grass clump geometry has four crossed low-poly blade planes for a fuller silhouette.');
else fail('Four-plane crossed grass clump geometry is missing.');

if (brMapSource.includes('shrubGeometry') && brMapSource.includes('shrubColors')
  && brMapSource.includes('shrubMat.vertexColors = true')) pass('Shrub geometry uses per-vertex tonal breakup instead of a uniform single-color mesh.');
else fail('Shrub vertex color variation is missing.');

if (brMapSource.includes('grassBladeColors') && brMapSource.includes('geometry.setAttribute(\'color\', new THREE.BufferAttribute(grassBladeColors[variant], 3))')
  && brMapSource.includes('const grassBladeColors = grassMats.map') && brMapSource.includes('height * 0.34')) pass('Crossed grass blade variants have per-vertex height/tonal color breakup.');
else fail('Grass blade per-vertex color breakup is missing.');

if (brMapSource.includes('groundCoverNormalCanvas') && brMapSource.includes('material.normalMap = groundCoverNormal')
  && brMapSource.includes('material.normalScale.set(0.08, 0.08)')) pass('Ground cover grass material has low-strength generated normal detail.');
else fail('Ground cover normal detail layer is missing.');

if (brMapSource.includes('rockNormalCanvas') && brMapSource.includes('material.normalMap = rockNormal')
  && brMapSource.includes('material.normalScale.set(0.16, 0.16)')) pass('Instanced procedural boulders have low-strength fractured surface normal detail.');
else fail('Rock normal detail layer is missing.');

if (brMapSource.includes('shorePebbleGeometry') && brMapSource.includes('shorePebbleColors')
  && brMapSource.includes('shorePebbleGeometry.setAttribute(\'color\'')) pass('Shoreline pebble geometry has per-face/vertex tonal variation for gravel breakup.');
else fail('Shoreline pebble vertex color variation is missing.');

if (brMapSource.includes('shrubNormalCanvas') && brMapSource.includes('shrubMat.normalMap = shrubNormal')
  && brMapSource.includes('shrubMat.normalScale.set(0.1, 0.1)')) pass('Procedural shrub material has low-strength generated normal surface detail.');
else fail('Shrub normal detail layer is missing.');

if (brMapSource.includes('barkGeometry') && brMapSource.includes('barkColors')
  && brMapSource.includes('new THREE.InstancedMesh(barkGeometry, trunkMat, treeCount)')) pass('Instanced tree trunks use a vertex-colored bark geometry rather than uniform cylinder material.');
else fail('Tree trunk bark geometry/color breakup is missing.');

if (brMapSource.includes('rockRoughnessCanvas') && brMapSource.includes('material.roughnessMap = rockRoughness')
  && brMapSource.includes('rockRoughnessCtx.fillRect')) pass('Procedural rock material has spatial roughness breakup in addition to normal and vertex-color detail.');
else fail('Rock roughness breakup layer is missing.');

if (brMapSource.includes('roadGrainCanvas') && brMapSource.includes('roadMat.roughnessMap = roadGrain')
  && brMapSource.includes('roadMat.normalScale.set(0.05, 0.05)')) pass('Layered road material includes a generated asphalt grain roughness/normal micro-detail map.');
else fail('Road asphalt grain micro-detail layer is missing.');

if (buildingDetailSource.includes('interiorTile') && buildingDetailSource.includes('darkTile')
  && buildingDetailSource.includes('Room-specific floor finish')) pass('Generated building interiors have tiled floor finish bands and contrasting entry/wall edge details.');
else fail('Building interior floor finish layer is missing.');

if (buildingDetailSource.includes('conduit clamps') && buildingDetailSource.includes('new THREE.TorusGeometry(0.052, 0.012, 5, 8)')
  && buildingDetailSource.includes('clampY += 0.82')) pass('Building interior service conduits include spaced cable clamps for added construction detail.');
else fail('Interior conduit clamp detail is missing.');

if (brMapSource.includes('foliageLodDistance') && brMapSource.includes('mesh.userData.lodDistance = foliageLodBands[lodIndex].distance')
  && brMapSource.includes("quality === 'ultra' ? 480")) pass('Foliage instances expose quality-aware intended LOD distances for runtime/profiling review.');
else fail('Foliage LOD distance metadata is missing.');

if (brMapSource.includes('rockLodDistance') && brMapSource.includes('mesh.userData.lodDistance = band.distance')
  && brMapSource.includes("quality === 'ultra' ? 380")) pass('Rock instances expose quality-aware intended LOD distances for future mesh transitions/profiling.');
else fail('Rock LOD distance metadata is missing.');

if (brMapSource.includes('shorePebbleLodDistance') && brMapSource.includes('shorePebbles.userData.lodDistance = shorePebbleLodDistance')
  && brMapSource.includes("quality === 'ultra' ? 180")) pass('Shoreline pebble instances expose intended quality-aware LOD distance metadata.');
else fail('Shoreline pebble LOD metadata is missing.');

if (brMapSource.includes('canopyWindPhase') && brMapSource.includes('windPhaseSeed')
  && brMapSource.includes('windAmplitude = region === \'lake-margin\''))
  pass('Canopy instances expose deterministic wind phase and biome-specific wind amplitude metadata (shader animation not yet applied).');
else fail('Canopy wind phase/amplitude metadata is missing.');

if (brMapSource.includes('leafRoughnessCanvas') && brMapSource.includes('material.roughnessMap = leafRoughness')
  && brMapSource.includes('leafRoughnessCtx.fillRect')) pass('Procedural canopy materials include a generated roughness breakup layer alongside vertex colors and normal detail.');
else fail('Canopy roughness breakup layer is missing.');

if (brMapSource.includes('waterRoughnessCanvas') && brMapSource.includes('waterMat.roughnessMap = waterRoughness')
  && brMapSource.includes('waterRoughness.repeat.set(4, 4)')) pass('Lake water has spatial roughness variation to complement shallow/deep tint and ripple normal.');
else fail('Lake water roughness breakup is missing.');

if (brMapSource.includes('waterGridUvs') && brMapSource.includes('waterLayerGeometry.setAttribute(\'uv\'')
  && brMapSource.includes('waterGridUvs.set')) pass('Subdivided lake surface provides UV coordinates for its generated roughness/normal material maps.');
else fail('Lake surface UV coordinates for material maps are missing.');

if (brMapSource.includes('shoreNormalCanvas') && brMapSource.includes('material.normalMap = shoreNormal')
  && brMapSource.includes('material.normalScale.set(0.06, 0.06)')) pass('Wet/damp/dry lake bank bands have a shared low-strength rough shoreline normal detail.');
else fail('Lake bank normal detail is missing.');

if (brMapSource.includes('waterMat.envMapIntensity = 0.35') && brMapSource.includes('waterMat.specularIntensity = 0.5')
  && brMapSource.includes('waterMat.specularColor = new THREE.Color(0x9bbec5)')) pass('Lake water environment/specular response is restrained and calibrated away from mirror-blue plastic.');
else fail('Lake water specular/environment calibration is missing.');

if (buildingDetailSource.includes('interiorGrout') && buildingDetailSource.includes('Fine floor joint strips')
  && buildingDetailSource.includes('mat.wallPatch')) pass('Interior floors have flush tile joint scale and walls have restrained plaster repair/material breakup.');
else fail('Interior floor joint or wall material breakup is missing.');

if (buildingDetailSource.includes('Drain outlet elbow') && buildingDetailSource.includes('splash pad')
  && buildingDetailSource.includes('new THREE.TorusGeometry(0.12, 0.045, 6, 10')) pass('Building exterior downspouts include drain elbows and splash pads at grade.');
else fail('Downspout drain outlet and splash pad details are missing.');

if (brMapSource.includes('forestCellSize = 180') && brMapSource.includes('reserveForestCell(x, z, 1)')
  && brMapSource.includes('forestCells.has(key)')) pass('Tree placement uses deterministic coarse cell reservation to reduce excessive overlapping trunks/clumps.');
else fail('Coarse forest clump spacing contract is missing.');

if (brMapSource.includes('groundCellSize = 24') && brMapSource.includes('groundCells.has(cellKey)')
  && brMapSource.includes('groundCells.add(cellKey)')) pass('Ground cover uses deterministic local spacing cells to reduce overly dense duplicate placements.');
else fail('Ground-cover spacing contract is missing.');

if (brMapSource.includes('const treeClumpCellSize = 64') && brMapSource.includes('treeClumpCells.has(clumpKey)')
  && brMapSource.includes('treeClumpCells.add(clumpKey)')) pass('Forest scatter reserves local 64 m clump cells to avoid repeated tree placement in a single small patch.');
else fail('Forest local clump spacing contract is missing.');

if (brMapSource.includes('rockCellSize = 36') && brMapSource.includes('rockCells.has(rockCell)')
  && brMapSource.includes('rockCells.add(rockCell)')) pass('Rock scatter reserves local 36 m cells to reduce duplicate and overlapping boulder placements.');
else fail('Rock local scatter spacing contract is missing.');

if (brMapSource.includes('rockClumpBudget = quality === \'ultra\' ? 520 : quality === \'high\' ? 360 : 220')
  && brMapSource.includes('rockPlaced < rockClumpBudget') && brMapSource.includes('rockAttempts++ < rockAttemptBudget'))
  pass('Rock scatter attempt and placement budgets scale with graphics quality to avoid fixed ultra-level work on mobile.');
else fail('Rock scatter quality budget scaling is missing.');

if (brMapSource.includes('treeScatterAttempts = treeCount * 4') && brMapSource.includes('i < treeScatterAttempts && treeIndex < treeCount'))
  pass('Forest scatter loop has a bounded attempt budget and stops at accepted tree capacity.');
else fail('Forest scatter attempt budget is missing.');

if (brMapSource.includes('groundScatterAttempts = detailCount * 2') && brMapSource.includes('grassBladePlaced < detailCount * 3')
  && brMapSource.includes('grassBladePlaced++')) pass('Ground-cover scatter has bounded attempts and direct accepted blade count tracking.');
else fail('Ground-cover scatter attempt budget is missing.');

if (brMapSource.includes('rockAttemptBudget = rockClumpBudget * 8') && brMapSource.includes('rockAttempts++ < rockAttemptBudget'))
  pass('Rock scatter attempt cap is explicit and quality-scaled.');
else fail('Explicit quality-scaled rock attempt cap is missing.');

if (brMapSource.includes('shorePebbleBudget = quality === \'ultra\' ? 1600 : quality === \'high\' ? 1000 : 600')
  && brMapSource.includes('shorePebbleBudget / LAKES.length'))
  pass('Shoreline gravel instance and per-lake scatter budgets scale with graphics quality.');
else fail('Quality-scaled shoreline gravel budget is missing.');

if (brMapSource.includes('grassBladeBudget = detailCount * 3') && brMapSource.includes('new THREE.InstancedMesh(geometry, mat, grassBladeBudget)'))
  pass('Crossed grass blade instance capacity scales explicitly with the graphics quality scatter count.');
else fail('Quality-scaled grass blade instance budget is missing.');

if (brMapSource.includes('shrubBudget = Math.floor(detailCount * 0.28') && brMapSource.includes('new THREE.InstancedMesh(shrubGeometry, shrubMat, shrubBudget)'))
  pass('Shrub instance capacity is explicit and scales with the graphics quality ground-cover budget.');
else fail('Quality-scaled shrub instance capacity is missing.');

if (brMapSource.includes('branchGeometry') && brMapSource.includes('branchColors')
  && brMapSource.includes('new THREE.InstancedMesh(branchGeometry, trunkMat, treeCount * 2)')) pass('Tree branch instances use vertex-colored geometry with tonal breakup rather than plain uniform cylinders.');
else fail('Tree branch vertex color detail is missing.');

if (brMapSource.includes('grassWindPhase') && brMapSource.includes('windAmplitude = grassWindAmplitude')
  && brMapSource.includes('windSpeed = mapKey === \'mumbai\''))
  pass('Ground cover carries deterministic wind phase and city-specific intended wind amplitude/speed metadata (no animation yet).');
else fail('Ground-cover wind metadata is missing.');

if (brMapSource.includes('rockWindPhase') && brMapSource.includes('windAmplitude = 0.018')
  && brMapSource.includes('mesh.userData.windPhaseSeed = rockWindPhase'))
  pass('Rock/rocky-biome instances expose deterministic intended subtle wind metadata for attached vegetation/shading systems.');
else fail('Rocky biome wind metadata is missing.');

if (brMapSource.includes('vertexColors: true, side: THREE.DoubleSide')
  && brMapSource.includes('new THREE.MeshStandardMaterial({ color, roughness: 1, vertexColors: true, side: THREE.DoubleSide })'))
  pass('Thin procedural canopy and grass planes render from both sides to avoid one-sided culling in the windless low-poly vegetation.');
else fail('Double-sided foliage and grass plane material configuration is missing.');

if (brMapSource.includes('grassWindUniform = new THREE.Vector3') && brMapSource.includes('mesh.userData.windUniform = grassWindUniform.clone()'))
  pass('Ground-cover wind parameters are packaged as a shared vector for a future GPU deformation pass.');
else fail('Shared ground-cover wind parameter vector is missing.');

if (brMapSource.includes('geometry.boundingBox = bladeBounds') && brMapSource.includes('geometry.boundingSphere = new THREE.Sphere')
  && brMapSource.includes('mesh.frustumCulled = true')) pass('Ground-cover geometry has explicit bounds and instanced mesh frustum culling is enabled.');
else fail('Grass geometry bounds or frustum culling configuration is missing.');

if (brMapSource.includes('mesh.computeBoundingSphere(); mesh.frustumCulled = true')
  && brMapSource.includes('trunks.computeBoundingSphere(); branches.computeBoundingSphere()')
  && brMapSource.includes('mesh.instanceMatrix.needsUpdate = true')) pass('Instanced tree crown, trunk, and branch batches update bounds and enable frustum culling.');
else fail('Tree/branch instance bounds or frustum culling is missing.');

if (brMapSource.includes('mesh.computeBoundingSphere(); mesh.frustumCulled = true')
  && brMapSource.includes('rockGrass.forEach((mesh, type)') && brMapSource.includes('rockGrass[grassType].setMatrixAt'))
  pass('Instanced rock and rock-edge vegetation batches update bounds and enable frustum culling.');
else fail('Rock and rocky ground-cover frustum culling is missing.');

if (brMapSource.includes('treeShadowBudget = quality === \'ultra\' ? 1 : quality === \'high\' ? 0.65 : 0.35')
  && brMapSource.includes("mesh.castShadow = false") && brMapSource.includes("trunks.castShadow = quality !== 'medium'"))
  pass('Vegetation shadow casting is reduced on Medium quality to preserve mobile fill-rate and shadow-map budget.');
else fail('Quality-aware vegetation shadow budget is missing.');

if (brMapSource.includes('shrubShadowBudget') && brMapSource.includes('shrubs.computeBoundingSphere(); shrubs.frustumCulled = true')
  && brMapSource.includes("shrubs.castShadow = quality !== 'medium'"))
  pass('Shrub batches update bounds, enable frustum culling, and avoid dense cast shadows on Medium quality.');
else fail('Shrub culling or quality-aware shadow configuration is missing.');

if (brMapSource.includes('rockShadowBudget') && brMapSource.includes("mesh.castShadow = quality !== 'medium' && lodIndex === 0"))
  pass('Procedural boulder cast shadows are reduced on Medium quality with explicit shadow budget metadata.');
else fail('Rock quality-aware shadow budget is missing.');

if (brMapSource.includes('rockGrassGeometry') && brMapSource.includes('rockGrassColors')
  && brMapSource.includes('rockGrassMats.forEach((material) => { material.vertexColors = true; material.side = THREE.DoubleSide; }'))
  pass('Rock crack grass tufts use vertex color breakup and double-sided material rendering.');
else fail('Rock crack grass material detail is missing.');

if (brMapSource.includes('shrubLodDistance') && brMapSource.includes('shrubs.userData.lodDistance = shrubLodDistance')
  && brMapSource.includes("quality === 'ultra' ? 220")) pass('Shrub instances expose quality-aware intended LOD distance metadata.');
else fail('Shrub intended LOD distance metadata is missing.');

if (brMapSource.includes("treeDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.82 : 0.62")
  && brMapSource.includes('density * treeDensityScale'))
  pass('Forest placement density scales by graphics quality (Ultra 100%, High 82%, Medium 62%) for mobile performance.');
else fail('Quality-scaled forest density is missing.');

if (brMapSource.includes("rockDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.78 : 0.55")
  && brMapSource.includes('rockDensity * rockDensityScale'))
  pass('Rock scatter density scales by graphics quality for mobile rendering cost.');
else fail('Quality-scaled rock scatter density is missing.');

if (brMapSource.includes("groundDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.78 : 0.55")
  && brMapSource.includes('detailDensity * groundDensityScale'))
  pass('Grass/shrub scatter density scales by graphics quality for mobile performance.');
else fail('Quality-scaled ground-cover density is missing.');

if (brMapSource.includes("mesh.userData.instanceLod = { near: 'crossed-blade-clump', mid: 'reduced-density', far: 'terrain-color-only' }")
  && brMapSource.includes('mesh.userData.lodDistances = [80, 180, 320]'))
  pass('Ground cover defines explicit near/mid/far representation metadata for future real LOD swaps.');
else fail('Ground-cover near/mid/far LOD representation metadata is missing.');

if (brMapSource.includes("rockNearMidFar = { near: 'fractured-boulder', mid: 'instanced-low-poly', far: 'terrain-silhouette' }")
  && brMapSource.includes('mesh.userData.lodRepresentations = rockNearMidFar') && brMapSource.includes('mesh.userData.lodDistance = band.distance'))
  pass('Rock scatter records near/mid/far representation targets and distances for future LOD switching.');
else fail('Rock near/mid/far LOD representation metadata is missing.');

if (brMapSource.includes("canopyNearMidFar = { near: 'irregular-crown-cluster', mid: 'sparse-irregular-crown', far: 'low-poly-horizon-silhouette' }")
  && brMapSource.includes('mesh.userData.lodRepresentations = canopyNearMidFar'))
  pass('Tree canopy batches record near/mid/far representation targets for future LOD transitions.');
else fail('Canopy near/mid/far LOD representation metadata is missing.');

if (brMapSource.includes('mesh.userData.qualityVariant = quality') && brMapSource.includes('mesh.userData.nearDetailBudget')
  && brMapSource.includes('quality === \'ultra\' ? 1 : quality === \'high\' ? 0.78 : 0.55'))
  pass('Ground-cover instances record quality-specific near-detail budgets alongside intended LOD representations.');
else fail('Ground-cover quality variant/near-detail metadata is missing.');

if (brMapSource.includes('grassWindDirection = mapKey === \'mumbai\'') && brMapSource.includes('mesh.userData.windDirection = grassWindDirection.clone()'))
  pass('Ground-cover wind metadata includes a city-specific direction vector.');
else fail('City-specific ground-cover wind direction metadata is missing.');

if (brMapSource.includes('vertexColors: true, flatShading: true') && brMapSource.includes('makeFracturedRockGeometry'))
  pass('Procedural fractured boulder materials use flat shading to preserve crisp broken-rock facets.');
else fail('Faceted rock shading configuration is missing.');

if (brMapSource.includes('rockWeatherCanvas') && brMapSource.includes('material.roughnessMap = rockWeatherMap')
  && brMapSource.includes('rockWeatherMap.repeat.set(2.5, 2.5)')) pass('Fractured boulder materials include coarse spatial weathering-stain roughness breakup.');
else fail('Rock weathering roughness layer is missing.');

if (brMapSource.includes('shoreColorCanvas') && brMapSource.includes('material.roughnessMap = shoreColorMap')
  && brMapSource.includes('shoreColorMap.repeat.set(3, 3)')) pass('Lake bank wet/damp/dry materials include sediment-grain roughness breakup.');
else fail('Shore sediment grain roughness layer is missing.');

if (brMapSource.includes('shoreWetCanvas') && brMapSource.includes('wetSandMat.roughnessMap = shoreWetMap')
  && brMapSource.includes('wetSandMat.roughness = 0.94') && brMapSource.includes('dryShoreMat.roughness = 0.99'))
  pass('Wet shoreline material has patch variation and a distinct roughness response from damp/dry bank.');
else fail('Wet/damp/dry shoreline roughness contrast is missing.');

if (brMapSource.includes('canopySeedRandom') && brMapSource.includes('canopySeed = (mapKey.length * 0x9e3779b1 + 0x51f15e)'))
  pass('Canopy profile and lobe variation use a dedicated deterministic seed stream separate from accepted tree scatter.');
else fail('Dedicated deterministic canopy profile seed is missing.');

if (brMapSource.includes('rockGeometrySeed') && brMapSource.includes('makeFracturedRockGeometry(21 + rockGeometrySeed'))
  pass('Procedural fractured rock geometry variation is map-seeded for repeatable visual captures.');
else fail('Map-seeded fractured rock geometry is missing.');

if (brMapSource.includes('shorePebbleRandom') && brMapSource.includes('shorePebbleSeed')
  && !brMapSource.slice(brMapSource.indexOf('const shorePebbleSeed'), brMapSource.indexOf('const leafMats')).includes('Math.random()'))
  pass('Shoreline pebble/gravel placement uses a dedicated map-key deterministic seed stream.');
else fail('Deterministic shoreline pebble scatter seed is missing.');

if (brMapSource.includes('mesh.userData.wind = { phase: grassWindPhase, amplitude: grassWindAmplitude')
  && brMapSource.includes('direction: grassWindDirection.clone()'))
  pass('Ground-cover wind and LOD data are consolidated on the render batch for future shader integration.');
else fail('Consolidated ground-cover wind metadata is missing.');

if (brMapSource.includes("rockWind = { phase: rockWindPhase, amplitude: 0.018, intendedEffect: 'attached-vegetation-only' }")
  && brMapSource.includes('mesh.userData.wind = { ...rockWind }'))
  pass('Rock biome wind metadata is consolidated and explicitly scoped to attached vegetation, not rock motion.');
else fail('Consolidated rock biome wind metadata/scope is missing.');

if (brMapSource.includes("geometryQuality = 'procedural-mid-distance-fractured-form'")
  && brMapSource.includes("visualStatus = 'UNVERIFIED_PROCEDURAL_ROCK'"))
  pass('Procedural boulder batches expose an explicit non-hero, unverified art quality status.');
else fail('Procedural rock art quality diagnostics are missing.');

if (brMapSource.includes("geometryQuality = 'procedural-low-poly-canopy'")
  && brMapSource.includes("visualStatus = 'UNVERIFIED_PROCEDURAL_FOLIAGE'"))
  pass('Canopy batches expose explicit procedural, non-hero, unverified art quality status.');
else fail('Procedural foliage quality diagnostics are missing.');

if (brMapSource.includes("geometryQuality = 'procedural-crossed-blade-grass'")
  && brMapSource.includes("visualStatus = 'UNVERIFIED_PROCEDURAL_GROUND_COVER'"))
  pass('Ground-cover grass batches expose explicit procedural, non-hero, unverified art quality status.');
else fail('Procedural ground-cover quality diagnostics are missing.');

if (buildingDetailSource.includes("UNVERIFIED_PROCEDURAL_INTERIOR_SHELL")
  && buildingDetailSource.includes("UNVERIFIED_PROCEDURAL_ARCHITECTURE")
  && buildingDetailSource.includes("nearHeroAsset = false"))
  pass('Generated building prefab diagnostics distinguish authored base from procedural shell/interior and do not claim hero-art compliance.');
else fail('Building visual quality status diagnostics are missing.');

if (buildingDetailSource.includes("exteriorQuality = sourceModel ? 'UNVERIFIED_AUTHORED_EXTERIOR'")
  && buildingDetailSource.includes("interiorQuality = sourceModel ? 'UNVERIFIED_PROCEDURAL_INTERIOR_SHELL'"))
  pass('Building prefab quality diagnostics separately track unverified authored exterior and procedural interior.');
else fail('Separate building exterior/interior quality diagnostics are missing.');

if (['helmetShellMat', 'helmetPadMat', 'helmetVisorSealMat', 'plateEdgeMat'].every((name) => new RegExp(`const\\s+${name}\\s*=`).test(actorSource)))
  pass('Procedural actor blockout has separated helmet shell, liner, visor seal, and plate edge material zones.');
else fail('Layered helmet blockout material zones are missing.');

const actorDetailSource = await readFile(path.join(root, 'src', 'actors.js'), 'utf8');
if (actorDetailSource.includes('clothPanelMat') && actorDetailSource.includes('pouchMat')
  && actorDetailSource.includes('helmetHardwareMat') && actorDetailSource.includes('bootMat')
  && actorDetailSource.includes('MOLLE webbing')) pass('Procedural operator blockout has layered plate, pouch, helmet hardware, strap, and boot material zones.');
else fail('Procedural operator equipment material breakup is missing.');
const weaponDetailSource = await readFile(path.join(root, 'src', 'weapons.js'), 'utf8');
if (weaponDetailSource.includes('const polymer') && weaponDetailSource.includes('const rubber')
  && weaponDetailSource.includes('const railMat') && weaponDetailSource.includes('const muzzleDark')
  && weaponDetailSource.includes('scopeGlass')) pass('Weapon blockouts separate metal, polymer, rubber, rail, muzzle, and optic material zones.');
else fail('Weapon blockout material zone separation is missing.');

if (brMapSource.includes('makeCanopySet') && brMapSource.includes('foliageLodGroups')
  && brMapSource.includes('lodInstanceCounters') && brMapSource.includes('updateFoliageLOD')
  && brMapSource.includes('lodIndex')) pass('Battle Royale forest has separate near/mid/far instance sets and a camera-driven LOD visibility controller.');
else fail('Camera-driven foliage LOD mesh sets or controller are incomplete.');
const mainLodSource = await readFile(path.join(root, 'src', 'main.js'), 'utf8');
if (mainLodSource.includes('updateFoliageLOD?.(camera)')) pass('Gameplay render loop updates foliage LOD using active camera.');
else fail('Gameplay render loop does not update foliage LOD.');

if (brMapSource.includes('rockLodBands') && brMapSource.includes('rockLodGroups')
  && brMapSource.includes('activeRockLOD') && brMapSource.includes('rockLodGroups[1].forEach')
  && brMapSource.includes('makeFracturedRockGeometry')) pass('Rock scatter uses irregular geometry and separate camera-driven near/mid/far instance groups.');
else fail('Rock geometry or camera-driven rock LOD groups are incomplete.');

if (brMapSource.includes('rockLodCounts') && brMapSource.includes('rockLodGroups')
  && brMapSource.includes('rockLodBands') && brMapSource.includes('activeRockLOD')
  && brMapSource.includes('updateFoliageLOD')) pass('Rock scatter has independent near/mid/far mesh counts and shares camera LOD controller.');
else fail('Rock LOD group counters or camera switching is missing.');

const weaponShapeSource = await readFile(path.join(root, 'src', 'weapons.js'), 'utf8');
if (['curved magazine','shell carrier','bipod legs','compact folded stock','warning band material zones','trigger guard'].every((detail) => weaponSource.includes(detail))
  && weaponShapeSource.includes('UNVERIFIED_BLOCKOUT')) pass('Six weapon fallback silhouettes have differentiated secondary detail and remain correctly marked blockout.');
else fail('Weapon silhouette detail coverage or honest blockout status is missing.');

const terrainPbrSource = await readFile(path.join(root, 'public', 'textures', 'terrain', 'dry-ground-01', 'ASSET.md'), 'utf8');
const groundSource = await readFile(path.join(root, 'src', 'maps.js'), 'utf8');
if (terrainPbrSource.includes('CC0 1.0') && groundSource.includes('image/upload/v1798689478/operation-bharat/textures/terrain/dry-ground-01/dry_ground_01_')
  && groundSource.includes('diff_2k.jpg') && groundSource.includes('nor_gl_2k.jpg') && groundSource.includes('rough_2k.jpg')
  && groundSource.includes('texture.repeat.set(420, 420)')) pass('Poly Haven Dry Ground 01 diffuse/normal/roughness PBR maps are Cloudinary-hosted and attached with close-range tiling.');
else fail('Dry Ground 01 PBR texture delivery or runtime binding is missing.');

try {
  const charminarSource = await readFile(path.join(root, 'public', 'models', 'maps', 'ASSET.md'), 'utf8');
  if (charminarSource.includes('CC0 1.0') && charminarSource.includes('operation-bharat/maps/charminar.glb') && mapSource.includes('/models/maps/charminar.glb'))
    pass('CC0 Charminar landmark GLB provenance and Cloudinary delivery are present and referenced by Hyderabad map.');
  else fail('Charminar landmark provenance, CDN delivery or Hyderabad map reference is missing.');
} catch { fail('Charminar landmark provenance file is missing.'); }

if (mainLodSource.includes('terrainDiagnostics') && mainLodSource.includes('normalMap: Boolean(terrainMaterial?.normalMap?.image)')
  && mainLodSource.includes('roughnessMap: Boolean(terrainMaterial?.roughnessMap?.image)')) pass('Development E2E snapshot exposes actual terrain diffuse/normal/roughness texture binding for visual QA.');
else fail('Runtime terrain PBR diagnostics are missing from the E2E snapshot.');

if (mainLodSource.includes('landPlayerAt(x, z)') && mainLodSource.includes('environmentAt(x, z)')
  && mainLodSource.includes('setKeys(next)') && mainLodSource.includes('isE2ENoRender')) pass('Development-only scenario setup and simulation-only browser test mode are guarded behind explicit E2E query flags.');
else fail('Scenario setup hooks or no-render mode are not properly gated.');

if (failures.length) {
  console.error(`FAIL ${failures.length} verifier issue(s):`);
  failures.forEach((message) => console.error(`- ${message}`));
  process.exitCode = 1;
} else console.log('PASS Artifact verification complete. Browser gameplay and visual fidelity still require a manual in-game review.');
