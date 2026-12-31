import { CITY_PLANS, WORLD_BOUNDS } from '../src/worldPlan.js';
import { MAP_CONFIGS } from '../src/maps.js';
import { BUILDING_CATALOG } from '../src/buildings.js';
import { WEAPONS, WEAPON_SKIN_STATUS } from '../src/weapons.js';
import { VEHICLE_CATALOG } from '../src/vehicles.js';

const cityRows = Object.entries(CITY_PLANS).map(([cityId, city]) => ({
  id: cityId,
  label: city.label,
  districts: city.districts.map((district) => ({
    id: district.id,
    label: district.label,
    center: district.center,
    radius: district.radius,
    terrainRegionId: district.terrain,
    role: district.role,
    landmark: district.landmark
  })),
  routes: city.routes.map(({ id, label, kind }) => ({ id, label, kind })),
  bridges: city.bridges.map(({ id, label, length, width }) => ({ id, label, length, width })),
  plannedVehicles: city.vehicles.map(({ type, at }) => ({ type, district: at }))
}));

const terrainRegionIds = [...new Set(cityRows.flatMap((city) => city.districts.map((district) => district.terrainRegionId)))].sort();
const buildingRows = Object.entries(BUILDING_CATALOG).map(([id, value]) => ({ id, ...value }));
const weaponRows = WEAPONS.map((weapon) => ({
  id: weapon.id, name: weapon.name, glb: weapon.glb, damage: weapon.dmg,
  fireRate: weapon.rate, magazine: weapon.mag, reloadSeconds: weapon.reload,
  spread: weapon.spread, pellets: weapon.pellets, adsFov: weapon.adsFov,
  scope: Boolean(weapon.scope), explosive: Boolean(weapon.boom),
  skinStatus: WEAPON_SKIN_STATUS?.[weapon.id] ?? 'UNVERIFIED'
}));
const vehicleRows = Object.entries(VEHICLE_CATALOG).map(([id, value]) => ({ id, ...value }));

const report = {
  schemaVersion: 1,
  generatedBy: 'scripts/export-issue14-source-inventory.mjs',
  sourceFiles: ['src/worldPlan.js', 'src/maps.js', 'src/buildings.js', 'src/weapons.js', 'src/vehicles.js'],
  worldBounds: WORLD_BOUNDS,
  cities: cityRows,
  mapConfigs: Object.entries(MAP_CONFIGS).map(([id, value]) => ({ id, ...value })),
  terrainRegionIds,
  buildings: buildingRows,
  weapons: weaponRows,
  vehicles: vehicleRows,
  manualAuditRequired: [
    'characters, model rigs, skeleton/bone map and animation clips',
    'aircraft and drop/jetpack assets and states',
    'procedural vegetation, rocks, terrain dressing and non-catalog props',
    'loot and pickup variants, effects, projectiles and sound events',
    'HUD, menus, minimap, keyboard/touch/orientation/accessibility behavior',
    'active asset-path references, unused files, fallback status, license and runtime quality',
    'interaction state coverage, visual evidence and per-requirement test links'
  ]
};
process.stdout.write(JSON.stringify(report, null, 2) + '\n');
