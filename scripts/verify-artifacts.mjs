import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY_PLANS, WORLD_BOUNDS } from '../src/worldPlan.js';
import { BUILDING_CATALOG } from '../src/buildings.js';
import { VEHICLE_CATALOG } from '../src/vehicles.js';
import { terrainHeight, terrainSurfaceHeight, waterAt } from '../src/terrain.js';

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
const closeVehicles = CITY_PLANS.hyderabad.vehicles.filter((vehicle) => Math.hypot(vehicle.x + 600, vehicle.z) < 1500);
if (closeVehicles.length < 2) fail('Hyderabad has no nearby vehicle hub within the initial Battle Royale arrival corridor.');
else pass(`${closeVehicles.length} Hyderabad vehicles are planned within 1.5 km of the initial arrival corridor.`);
const mapSource = await readFile(path.join(root, 'src', 'maps.js'), 'utf8');
if (!mapSource.includes('side: THREE.DoubleSide') || !mapSource.includes('new THREE.ShapeGeometry(waterShape')) fail('Lake water surfaces are missing robust two-sided polygon rendering.');
else pass('Lake water surfaces use a two-sided polygon mesh visible from above.');

for (const city of ['hyderabad', 'mumbai', 'bengaluru', 'delhi']) {
  const plan = CITY_PLANS[city];
  if (!plan || plan.districts.length < 8 || !plan.routes.length || !plan.vehicles.length) fail(`${city}: district, route, or vehicle plan is incomplete.`);
  else pass(`${city}: ${plan.districts.length} named districts, ${plan.routes.length} routes, ${plan.bridges.length} bridges, ${plan.vehicles.length} vehicles.`);
  for (const site of plan?.vehicles || []) if (!VEHICLE_CATALOG[site.type]) fail(`${city}: unknown vehicle type ${site.type}.`);
}

if (Object.keys(BUILDING_CATALOG).length < 6) fail('Fewer than six building prefabs are catalogued.');
else pass(`${Object.keys(BUILDING_CATALOG).length} building prefabs are catalogued.`);
if (!VEHICLE_CATALOG.ratha || !VEHICLE_CATALOG.rover) fail('Ratha and rover vehicle types are required.');
else pass('Ratha and rover vehicle types are registered.');

for (const [type, spec] of Object.entries(BUILDING_CATALOG)) {
  const model = path.join(root, 'public', 'models', 'buildings', 'mint-cc0', `${spec.asset}.glb`);
  try {
    const bytes = await readFile(model);
    if (bytes.length < 1024 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(8) !== bytes.length) fail(`${type}: invalid or empty GLB ${path.basename(model)}.`);
  } catch { fail(`${type}: missing model ${path.basename(model)}.`); }
}
if (!failures.some((message) => message.includes('building'))) pass('Every catalogued building has a nonempty, length-valid GLB.');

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

if (failures.length) {
  console.error(`FAIL ${failures.length} verifier issue(s):`);
  failures.forEach((message) => console.error(`- ${message}`));
  process.exitCode = 1;
} else console.log('PASS Artifact verification complete. Browser gameplay and visual fidelity still require a manual in-game review.');
