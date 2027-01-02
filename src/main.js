import './style.css';
import * as THREE from 'three/webgpu';
import { AssetManager } from './assets.js';
import { buildCityMap } from './maps.js';
import { WEAPONS } from './weapons.js';
import { createActor } from './actors.js';
import { SoundEngine } from './audio.js';
import { loadTerrainElevation, terrainHeight, terrainSurfaceHeight, waterAt, waterActorSurfaceLift } from './terrain.js';
import { getWaterFeatures } from './terrain.js';
import { PhysicsQueries } from './physics.js';
import { actorIntersectsSolid, raySolidDistance } from './collision.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const radarCanvas = $('radar');
const radarCtx = radarCanvas.getContext('2d');
const isTouch = matchMedia('(pointer: coarse)').matches;
const testParams = new URLSearchParams(window.location.search);
const isE2ETest = import.meta.env.DEV && testParams.has('e2e');
const isE2ENoRender = isE2ETest && testParams.has('noRender');
const sound = new SoundEngine();

// WebGPURenderer with WebGPU first and automatic WebGL2 fallback (Three.js r188).
// Browser QA uses the game's backend selection; forced WebGL2 can fail in headless
// or virtualized Chromium when its context provider is unavailable.
const renderer = new THREE.WebGPURenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  forceWebGL: false
});
renderer.setPixelRatio(isE2ETest ? 0.6 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = !isE2ETest;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

await renderer.init();

const backendLabel = renderer.backend?.isWebGPUBackend ? 'WEBGPU' : 'WEBGL2';
$('backend-badge').textContent = backendLabel;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.15, 14000);
const assets = new AssetManager(renderer);

// Guaranteed bright 3-point outdoor daylight rig
const hemiLight = new THREE.HemisphereLight(0xd0e6ff, 0x6b5848, 1.25);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe8c4, 2.6);
sunLight.position.set(48, 72, -32);
sunLight.castShadow = true;
sunLight.shadow.camera.left = -52;
sunLight.shadow.camera.right = 52;
sunLight.shadow.camera.top = 52;
sunLight.shadow.camera.bottom = -52;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 190;
sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.018;
  sunLight.shadow.radius = 2.2;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.65);
fillLight.position.set(-40, 35, 45);
scene.add(fillLight);

// Game state
let world = null;
let physicsQueries = null;
let physicsMovingSolids = new Set();
let skyDome = null;
let actors = [];
let fx = [];
let projectiles = [];
let me = null;
let running = false;
let matchTime = 300;
let diff = 1;
let shake = 0;
let hurt = 0;
let hitMarker = 0;
let bannerTimer = 0;
let adsActive = false;
let aimYaw = 0;
let aimPitch = 0;
let gameMode = 'arena';
let currentMapKey = 'hyderabad';
let roundNo = 1;
let roundWins = [0, 0];
let credits = 500;
let dropActive = false;
let dropTimer = 0;
let dropElapsed = 0;
let meDropped = false;
let dropLaneZ = 0;
let dropAnnounced = false;
let firstPerson = false;
let sprinting = false;
let safeRadius = 5650;
let zoneClock = 0;
let zoneMesh = null;
let roundBuyPending = false;
let buyClock = 0;
let roundPurchaseMade = false;

// Input state
const keys = {};
let firing = false;
let jetBtn = false;
let jumpRequested = false;
let medkits = 0;
let joy = null;
let look = null;
let stick = [0, 0];

const isPortraitMobile = matchMedia('(pointer: coarse) and (orientation: portrait)');
const mapTouchCoords = (e) => (isPortraitMobile.matches ? [e.clientY, window.innerWidth - e.clientX] : [e.clientX, e.clientY]);
isPortraitMobile.addEventListener('change', () => setTimeout(onResize, 120));

function onResize() {
  const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const portrait = isPortraitMobile.matches;
  const w = Math.round(portrait ? viewportHeight : viewportWidth);
  const h = Math.round(portrait ? viewportWidth : viewportHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  if (portrait) {
    document.body.style.width = `${w}px`;
    document.body.style.height = `${h}px`;
  } else {
    document.body.style.removeProperty('width');
    document.body.style.removeProperty('height');
  }
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', onResize);
window.visualViewport?.addEventListener('resize', onResize);
onResize();

// Collision & Raycasting helpers
function hitSolid(x, y, z, h = 1.85) {
  if (!world) return null;
  for (const s of world.solids) {
    if (actorIntersectsSolid(x, y, z, h, 0.42, s)) {
      return s;
    }
  }
  return null;
}

// Battle royale terrain is a gently rolling mesh rather than a collision box.
// Keep the simulation on that same height field so operators cannot fall
// through the rendered ground after the aircraft drop.
function slab(o, d, b, maxT) {
  return raySolidDistance(o, d, b, maxT);
}

function rayWorld(o, d, maxT = 120) {
  if (!world) return maxT;
  let best = maxT;
  if (physicsQueries) {
    best = physicsQueries.castRay(o, d, best);
    for (const solid of world.solids) if (physicsMovingSolids.has(solid)) best = slab(o, d, solid, best);
  } else {
    for (const s of world.solids) best = slab(o, d, s, best);
  }
  return best;
}

const actorBox = (a) => [a.p.x - 0.44, a.p.y, a.p.z - 0.44, a.p.x + 0.44, a.p.y + 1.92, a.p.z + 0.44];
const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

function showBanner(text) {
  $('banner').textContent = text;
  bannerTimer = 1.4;
}

function addKillFeed(text) {
  const el = document.createElement('div');
  el.className = 'kf-item';
  el.textContent = text;
  $('kill-feed').prepend(el);
  setTimeout(() => el.remove(), 4200);
}

function spawnBurst(pos, colorHex, count = 10, size = 0.5, life = 0.35) {
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: assets.glowTex,
      color: colorHex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sp.position.copy(pos);
    sp.scale.setScalar(size * (0.6 + Math.random() * 0.8));
    scene.add(sp);
    fx.push({
      mesh: sp,
      vel: new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6),
      life,
      maxLife: life
    });
  }
}

function spawnTracer(start, end) {
  const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe89e }));
  scene.add(line);
  fx.push({ mesh: line, vel: null, life: 0.055, maxLife: 0.055 });
}

function spawnActor(a) {
  const far = (pt) => Math.min(99, ...actors.filter((o) => o !== a && o.hp > 0).map((o) => Math.hypot(o.p.x - pt[0], o.p.z - pt[1])));
  const pt = [...world.spawns].sort((x, y) => far(y) - far(x))[0];
  a.p.set(pt[0], terrainSurfaceHeight(pt[0], pt[1], gameMode === 'battle-royale', currentMapKey), pt[1]);
  a.goal.copy(a.p);
  if (gameMode === 'clash-squad') {
    const side = a.team === 0 ? -1 : 1;
    const row = Math.floor(actors.filter((o) => o.team === a.team && o !== a).length / 2);
    a.p.set(side * 25, 0.12, (row - 0.5) * 10 + (actors.indexOf(a) % 2 ? 2.5 : -2.5));
  }
  a.v.set(0, 0, 0);
  a.hp = 100;
  a.fuel = 100;
  a.ammo = WEAPONS.map((w) => w.mag);
  a.ownedWeapons = WEAPONS.map(() => true);
  if (gameMode === 'battle-royale' && a === me) {
    a.ownedWeapons = WEAPONS.map(() => false);
    a.ammo = WEAPONS.map(() => 0);
  }
  a.cool = 0;
  a.rel = 0;
  a.dead = 0;
  a.root.visible = true;
  a.root.rotation.x = 0;
    const buyIndex = gameMode === 'clash-squad' && a === me ? a.w : +$('sel-weapon').value;
    a.setWeapon(a.isBot ? (Math.random() * WEAPONS.length) | 0 : buyIndex);
}

function nearestLoot(actor = me) {
  if (!actor || !world?.pickups) return null;
  let best = null, distance = 3.2;
  for (const pickup of world.pickups) {
    if (!pickup.loot || pickup.t > 0 || !pickup.m.visible) continue;
    const d = Math.hypot(actor.p.x - pickup.m.position.x, actor.p.z - pickup.m.position.z);
    if (d < distance && Math.abs(actor.p.y - pickup.y) < 2.8) { distance = d; best = pickup; }
  }
  return best;
}

function nearestDoor(actor = me) {
  if (!actor || !world?.doors?.length) return null;
  let best = null, distance = 3.4;
  for (const door of world.doors) {
    const d = Math.hypot(actor.p.x - door.x, actor.p.z - door.z);
    if (d < distance) { distance = d; best = door; }
  }
  return best;
}

function nearestVehicle(actor = me) {
  if (!actor || !world?.vehicles || dropActive || actor.vehicle) return null;
  let best = null, distance = 5.5;
  for (const vehicle of world.vehicles) {
    if (vehicle.occupied) continue;
    const d = Math.hypot(actor.p.x - vehicle.x, actor.p.z - vehicle.z);
    if (d < distance) { distance = d; best = vehicle; }
  }
  return best;
}

function exitVehicle(actor = me) {
  const vehicle = actor?.vehicle;
  if (!vehicle) return;
  const sideX = Math.cos(vehicle.yaw), sideZ = -Math.sin(vehicle.yaw);
  const spots = [1, -1].map((side) => [vehicle.x + sideX * side * 2.5, vehicle.z + sideZ * side * 2.5]);
  let spot = spots.find(([x, z]) => !hitSolid(x, terrainSurfaceHeight(x, z, true, currentMapKey), z));
  if (!spot) spot = spots[0];
  actor.p.set(spot[0], terrainSurfaceHeight(spot[0], spot[1], true, currentMapKey), spot[1]);
  actor.v.set(0, 0, 0);
  actor.yaw = vehicle.yaw;
  actor.vehicle = null;
  vehicle.occupied = false;
  if (vehicle.beacon) vehicle.beacon.visible = true;
  if (vehicle.markerRing) vehicle.markerRing.visible = true;
  vehicle.speed = 0;
  actor.setAnimationState(null);
  actor.setWeapon(actor.w);
  const halfWidth = vehicle.footprint.width / 2, halfLength = vehicle.footprint.length / 2;
  vehicle.solid[0] = vehicle.x - halfWidth; vehicle.solid[1] = vehicle.mesh.position.y; vehicle.solid[2] = vehicle.z - halfLength;
  vehicle.solid[3] = vehicle.x + halfWidth; vehicle.solid[4] = vehicle.mesh.position.y + vehicle.footprint.height; vehicle.solid[5] = vehicle.z + halfLength;
  world.solids.push(vehicle.solid);
  actor.root.visible = true;
  showBanner('VEHICLE EXITED');
}

function interact() {
  if (!me) return;
  if (me.vehicle) { exitVehicle(me); return; }
  const vehicle = nearestVehicle(me);
  if (vehicle) {
    const index = world.solids.indexOf(vehicle.solid);
    if (index >= 0) world.solids.splice(index, 1);
    me.vehicle = vehicle;
    vehicle.occupied = true;
    if (vehicle.beacon) vehicle.beacon.visible = false;
    if (vehicle.markerRing) vehicle.markerRing.visible = false;
    me.setAnimationState('vehicle');
    me.weaponMeshes.forEach((mesh) => { mesh.visible = false; });
    me.root.visible = true;
    showBanner('DRIVING · WASD TO STEER · E TO EXIT');
    return;
  }
  collectLoot();
}

function vehicleBlocked(vehicle, x, z) {
  for (const solid of world.solids) {
    if (x + 1.25 > solid[0] && x - 1.25 < solid[3] && z + 2.35 > solid[2] && z - 2.35 < solid[5]) return true;
  }
  for (const other of world.vehicles) {
    if (other !== vehicle && Math.hypot(x - other.x, z - other.z) < 4.6) return true;
  }
  return false;
}

function driveVehicle(actor, dt) {
  const vehicle = actor.vehicle;
  if (!vehicle) return;
  const throttle = (keys.KeyW | 0) - (keys.KeyS | 0) + stick[1];
  const steer = (keys.KeyD | 0) - (keys.KeyA | 0) + stick[0];
  if (Math.abs(throttle) > 0.05) vehicle.speed += Math.sign(throttle) * 15 * Math.abs(throttle) * dt;
  else vehicle.speed *= Math.max(0, 1 - dt * 1.65);
  vehicle.speed = THREE.MathUtils.clamp(vehicle.speed, -8, vehicle.maxSpeed || 30);
  if (Math.abs(vehicle.speed) > 0.2) vehicle.yaw += steer * Math.sign(vehicle.speed) * (0.35 + Math.abs(vehicle.speed) * 0.045) * dt;
  const nextX = vehicle.x + Math.sin(vehicle.yaw) * vehicle.speed * dt;
  const nextZ = vehicle.z + Math.cos(vehicle.yaw) * vehicle.speed * dt;
  if (Math.abs(nextX) < 3980 && Math.abs(nextZ) < 3980 && !vehicleBlocked(vehicle, nextX, nextZ)) {
    vehicle.x = nextX;
    vehicle.z = nextZ;
  } else {
    vehicle.speed *= -0.12;
  }
  const y = terrainSurfaceHeight(vehicle.x, vehicle.z, true, currentMapKey);
  vehicle.mesh.position.set(vehicle.x, y, vehicle.z);
  vehicle.mesh.rotation.set(0, vehicle.yaw, 0);
  if (vehicle.beacon) vehicle.beacon.position.set(vehicle.x, y + 72, vehicle.z);
  if (vehicle.markerRing) vehicle.markerRing.position.set(vehicle.x, y + 0.18, vehicle.z);
  vehicle.update?.(dt, vehicle.speed, steer);
  const halfWidth = vehicle.footprint.width / 2, halfLength = vehicle.footprint.length / 2;
  vehicle.solid[0] = vehicle.x - halfWidth; vehicle.solid[1] = y; vehicle.solid[2] = vehicle.z - halfLength;
  vehicle.solid[3] = vehicle.x + halfWidth; vehicle.solid[4] = y + vehicle.footprint.height; vehicle.solid[5] = vehicle.z + halfLength;
  actor.p.set(vehicle.x, y + 0.65, vehicle.z);
  actor.yaw = vehicle.yaw;
  actor.v.set(0, 0, 0);
  actor.animateAction(dt, Math.abs(vehicle.speed), true, false, false, false);
  aimYaw = vehicle.yaw;
}

function useMedkit() {
  if (!me || medkits <= 0 || me.hp >= 100) return;
  medkits--;
  me.hp = Math.min(100, me.hp + 55);
  hurt = 0;
  showBanner('MEDKIT USED · +55 HP');
}

function collectLoot() {
  const door = nearestDoor();
  if (door) {
    door.open = !door.open;
    door.target = door.open ? -Math.PI / 2 : 0;
    return;
  }
  const pickup = nearestLoot();
  if (!pickup || !me) return;
  if (pickup.kind === 'medkit') {
    medkits++;
    pickup.t = 35;
    showBanner('MEDKIT ADDED TO BACKPACK');
    return;
  }
  const index = pickup.weapon ?? 0;
  me.ownedWeapons[index] = true;
  me.ammo[index] = WEAPONS[index].mag;
  me.setWeapon(index);
  pickup.t = 35;
  showBanner(`LOOTED ${WEAPONS[index].name}`);
}

function reload(a) {
  if (gameMode === 'battle-royale' && !a.ownedWeapons[a.w]) return;
  if (!a.rel && a.ammo[a.w] < WEAPONS[a.w].mag) {
    a.rel = WEAPONS[a.w].reload;
  }
}

function damage(victim, attacker, amount) {
  if (victim.hp <= 0) return;
  victim.hp -= amount;
  if (attacker === me) hitMarker = Math.min(0.72, hitMarker + 0.24);
  if (victim === me) hurt = 0.72;
  if (victim.isBot && !victim.tg && attacker) victim.tg = attacker;

  if (victim.hp <= 0) {
    if (gameMode === 'battle-royale' || gameMode === 'clash-squad') victim.dead = 0.9;
    else victim.dead = 3.0;
    victim.deaths++;
    if (attacker) attacker.kills++;
    victim.flameSprites.forEach((s) => (s.visible = false));
    spawnBurst(victim.p.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff3b4d, 14, 0.75, 0.45);
    addKillFeed(attacker ? `${attacker.name} eliminated ${victim.name}` : `${victim.name} was lost to the zone`);
    if (attacker === me) {
      showBanner(`ELIMINATED ${victim.name.toUpperCase()}`);
      sound.elim();
    }
    if (gameMode === 'clash-squad') {
      if (!actors.some((a) => a.team === victim.team && a.hp > 0)) endClashRound(attacker.team);
    } else if (gameMode === 'battle-royale') {
      const alive = actors.filter((a) => a.hp > 0);
      if (alive.length <= 1) endBattleRoyale(alive[0] || attacker);
    } else if (attacker.kills >= 15) endMatch();
  }
}

function removeProjectile(projectile) {
  physicsQueries?.removeProjectile(projectile.id);
  scene.remove(projectile.mesh);
  projectile.mesh.geometry.dispose();
  projectile.mesh.material.dispose();
  const index = projectiles.indexOf(projectile);
  if (index >= 0) projectiles.splice(index, 1);
}

function detonateProjectile(projectile, position) {
  spawnBurst(position, 0xff7b1c, 22, 1.9, 0.55);
  sound.boom(0.32);
  if (me) shake = Math.max(shake, 3.5 / (6 + position.distanceTo(me.p)));
  for (const actor of actors) {
    const distance = position.distanceTo(actor.p.clone().add(new THREE.Vector3(0, 1, 0)));
    if (actor !== projectile.owner && distance < 4.5) {
      damage(actor, projectile.owner, WEAPONS[4].dmg * (1 - distance / 5.2));
    }
  }
  removeProjectile(projectile);
}

function shoot(a, dir) {
  const w = WEAPONS[a.w];
  if (a.cool > 0 || a.rel > 0) return;
  if (a.ammo[a.w] <= 0) return reload(a);

  // Bots still use the weapon's hit and reload rules, but their firing cadence
  // follows the selected difficulty so several bots cannot melt the player
  // with perfectly timed full-auto bursts.
  const botCadence = [1.65, 1.30, 1.0][diff] || 1;
  a.cool = w.rate * (a.isBot ? botCadence : 1);
  a.ammo[a.w]--;
  a.firePose = 0.14;
  a.recoil = Math.min(1, (a.recoil || 0) + 0.28);

  const origin = a.p.clone().add(new THREE.Vector3(0, 1.48, 0));
  const distToMe = me ? a.p.distanceTo(me.p) : 0;
  sound.shot(w.freq, a === me ? 0.14 : 0.75 / (8 + distToMe), w.rate > 0.5 ? 0.25 : 0.08);
  spawnBurst(origin.clone().addScaledVector(dir, 1.0), 0xffcf56, 3, 0.55, 0.09);
  if (a === me) shake = Math.max(shake, w.rate > 0.5 ? 0.14 : 0.028);

  const spread = a === me && adsActive ? w.spread * 0.35 : w.spread;

  if (w.boom && physicsQueries) {
    const direction = dir.clone().add(new THREE.Vector3(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2
    ).multiplyScalar(spread)).normalize();
    const position = origin.clone().addScaledVector(direction, 0.85);
    const velocity = direction.clone().multiplyScalar(42);
    const id = physicsQueries.spawnProjectile(position, velocity);
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.34, 3, 8),
      new THREE.MeshStandardMaterial({ color: 0x566045, metalness: 0.55, roughness: 0.38, emissive: 0x251008 })
    );
    mesh.scale.set(0.72, 0.72, 0.72);
    mesh.position.copy(position);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    mesh.castShadow = true;
    scene.add(mesh);
    projectiles.push({ id, owner: a, mesh, previous: position.clone(), age: 0 });
    return;
  }

  for (let i = 0; i < w.pellets; i++) {
    const d = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).multiplyScalar(spread)).normalize();
    let bestT = rayWorld(origin, d);
    let victim = null;
    for (const e of actors) {
      if (e !== a && e.hp > 0 && !(gameMode === 'clash-squad' && e.team === a.team)) {
        const t = slab(origin, d, actorBox(e), bestT);
        if (t < bestT) {
          bestT = t;
          victim = e;
        }
      }
    }
    const end = origin.clone().addScaledVector(d, bestT);
    spawnTracer(origin.clone().addScaledVector(d, 0.85), end);

    if (w.boom) {
      spawnBurst(end, 0xff7b1c, 22, 1.9, 0.55);
      sound.boom(0.32);
      if (me) shake = Math.max(shake, 3.5 / (6 + end.distanceTo(me.p)));
      for (const e of actors) {
        const q = end.distanceTo(e.p.clone().add(new THREE.Vector3(0, 1, 0)));
        if (e !== a && q < 4.5) damage(e, a, w.dmg * (1 - q / 5.2));
      }
    } else if (victim) {
      const headshot = end.y > victim.p.y + 1.48;
      spawnBurst(end, 0xff2a44, headshot ? 10 : 5, 0.38, 0.25);
      if (headshot && a === me) showBanner('HEADSHOT');
      damage(victim, a, w.dmg * (headshot ? 1.8 : 1));
    } else if (bestT < 119) {
      spawnBurst(end, 0xffd27a, 4, 0.32, 0.2);
    }
  }
}

function refreshActorWaterDepth(a, dt) {
  if (gameMode !== 'battle-royale') {
    a.waterDepth = 0;
    return;
  }
  a.waterProbeClock = (a.waterProbeClock || 0) - dt;
  const movedSinceWaterProbe = !a.waterProbePosition || a.waterProbePosition.distanceToSquared(a.p) > 1;
  if (a.waterProbeClock <= 0 || movedSinceWaterProbe) {
    const water = waterAt(a.p.x, a.p.z, currentMapKey);
    a.waterDepth = water ? Math.max(0, water.level - terrainHeight(a.p.x, a.p.z, true, currentMapKey)) : 0;
    a.waterProbePosition = a.p.clone();
    a.waterProbeClock = 0.4;
  }
}

function moveActor(a, dt, mx, mz, jet) {
  const poseSpeed = a.pose === 'prone' ? 0.34 : a.pose === 'crouch' ? 0.62 : a.pose === 'sit' ? 0 : 1;
  const waterSpeed = a.waterDepth > 0.55 && gameMode === 'battle-royale' ? 0.68 : 1;
  a.lastMoveWaterSpeed = waterSpeed;
  mx *= poseSpeed * waterSpeed;
  mz *= poseSpeed * waterSpeed;
  const floorY = terrainSurfaceHeight(a.p.x, a.p.z, gameMode === 'battle-royale', currentMapKey);
  const grounded = a.p.y <= floorY + 0.12 || !!hitSolid(a.p.x, a.p.y - 0.08, a.p.z);
  if (grounded && a.p.y < floorY) a.p.y = floorY;
  const k = Math.min(1, dt * (grounded ? 12 : 4.2));
  a.v.x += (mx - a.v.x) * k;
  a.v.z += (mz - a.v.z) * k;

  const flying = jet && a.fuel > 0;
  if (a === me && jumpRequested) {
    if (grounded && !jet) a.v.y = 7.4;
    jumpRequested = false;
  }
  if (jet && grounded && a.v.y <= 0) a.v.y = 6.2;
  if (flying && !grounded) {
    a.v.y = Math.min(7.5, a.v.y + 38 * dt);
    a.fuel = Math.max(0, a.fuel - 26 * dt);
  }
  if (grounded && !jet) a.fuel = Math.min(100, a.fuel + 36 * dt);
  a.v.y -= 18 * dt;

  a.flameSprites.forEach((sp) => {
    sp.visible = flying && !grounded;
    if (sp.visible) sp.scale.y = 0.7 + Math.random() * 0.45;
  });

  for (const ax of ['x', 'z']) {
    const q = a.p.clone();
    q[ax] += a.v[ax] * dt;
    const s = hitSolid(q.x, q.y, q.z);
    if (!s) {
      a.p[ax] = q[ax];
    } else if (grounded && s[4] - q.y <= 1.05 && !hitSolid(q.x, s[4] + 0.02, q.z)) {
      a.p[ax] = q[ax];
      a.p.y = s[4] + 0.02;
    } else {
      a.v[ax] = 0;
    }
  }

  const ny = a.p.y + a.v.y * dt;
  const sy = hitSolid(a.p.x, ny, a.p.z);
  if (ny <= terrainSurfaceHeight(a.p.x, a.p.z, gameMode === 'battle-royale', currentMapKey)) {
    a.p.y = terrainSurfaceHeight(a.p.x, a.p.z, gameMode === 'battle-royale', currentMapKey);
    a.v.y = 0;
  } else if (!sy) {
    a.p.y = ny;
  } else {
    if (a.v.y < 0) a.p.y = sy[4] + 0.002;
    a.v.y = 0;
  }

  a.firePose = Math.max(0, (a.firePose || 0) - dt);
  const swimming = gameMode === 'battle-royale' && a.waterDepth > 0.55 && !a.vehicle && a.hp > 0;
  a.setAnimationState(swimming && !a.firePose && !(a === me && firing) && !flying ? 'swim' : null);
  a.animateAction(dt, Math.hypot(a.v.x, a.v.z), grounded, flying && !grounded, (a === me && firing) || a.firePose > 0, a === me && adsActive);
}

function stepBot(a, dt) {
  const eye = a.p.clone().add(new THREE.Vector3(0, 1.48, 0));
  a.think -= dt;

  if (a.think <= 0) {
    a.think = 0.22 + Math.random() * 0.2;
    let best = 65;
    const old = a.tg;
    let found = null;
    for (const e of actors) {
      if (e !== a && e.hp > 0 && !(gameMode === 'clash-squad' && e.team === a.team)) {
        const d = e.p.clone().sub(a.p);
        const n = d.length();
        if (n < best && rayWorld(eye, d.clone().multiplyScalar(1 / n), n) >= n - 0.15) {
          best = n;
          found = e;
        }
      }
    }
    a.vis = !!found;
    if (found) {
      a.tg = found;
      a.goal.copy(found.p);
      if (found !== old) a.seen = 0;
    } else {
      a.tg = null;
      const radial = Math.hypot(a.p.x, a.p.z);
      if (gameMode === 'battle-royale' && radial > safeRadius * 0.78) {
        a.goal.set(a.p.x - (a.p.x / (radial || 1)) * 650, 0, a.p.z - (a.p.z / (radial || 1)) * 650);
      } else if (Math.hypot(a.goal.x - a.p.x, a.goal.z - a.p.z) < 3.5 || Math.random() < 0.05) {
        if (gameMode === 'battle-royale') {
          const angle = Math.random() * Math.PI * 2;
          const roam = 420 + Math.random() * 780;
          a.goal.set(THREE.MathUtils.clamp(a.p.x + Math.cos(angle) * roam, -3900, 3900), 0,
            THREE.MathUtils.clamp(a.p.z + Math.sin(angle) * roam, -3900, 3900));
        } else a.goal.set((Math.random() - 0.5) * 76, 0, (Math.random() - 0.5) * 76);
      }
    }
    if (Math.random() < 0.22) a.strafe *= -1;
    const moved = a.last ? Math.hypot(a.p.x - a.last.x, a.p.z - a.last.z) : 9;
    a.stuck = moved < 0.35 ? 0.85 : a.stuck;
    a.last = a.p.clone();
  }

  a.stuck = Math.max(0, a.stuck - dt);
  let gx = a.goal.x - a.p.x, gz = a.goal.z - a.p.z;
  const n = Math.hypot(gx, gz) || 1;
  gx /= n; gz /= n;

  let mx = gx, mz = gz;
  let jet = a.stuck > 0 || a.goal.y > a.p.y + 2.2;
  const t = a.tg;

  if (t && a.vis && t.hp > 0) {
    a.seen += dt;
    const d = t.p.clone().add(new THREE.Vector3(0, 1.25, 0)).sub(eye);
    const len = d.length();
    a.yaw = Math.atan2(d.x, d.z);
    const f = a.hp < 35 ? -1 : len > (a.w === 1 ? 8 : 20) ? 1 : len < 6 ? -0.7 : 0;
    mx = gx * f + gz * a.strafe * 0.7;
    mz = gz * f - gx * a.strafe * 0.7;
    jet = jet || t.p.y > a.p.y + 2.2;
    const react = [1.2, 0.85, 0.55][diff];
    const err = [0.16, 0.105, 0.07][diff] * (len > 18 ? 1.35 : 1);
    if (a.seen > react) {
      shoot(a, d.normalize().add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).multiplyScalar(err)).normalize());
    }
  } else {
    a.yaw = Math.atan2(gx, gz);
  }

  if (a.ammo[a.w] <= 0) reload(a);
  moveActor(a, dt, mx * 5.2, mz * 5.2, jet);
}

function drawRadar() {
  if (!me || !world) return;
  if (world.findDistrictAt) {
    const area = world.findDistrictAt(me.p.x, me.p.z);
    const nextLabel = `${world.cfg.label} · ${area?.label || 'Open Country'}`;
    if ($('radar-label').textContent !== nextLabel) $('radar-label').textContent = nextLabel;
  }
  const w = 136, half = w / 2, scale = 1.35;
  radarCtx.clearRect(0, 0, w, w);
  radarCtx.fillStyle = 'rgba(10, 15, 24, 0.85)';
  radarCtx.fillRect(0, 0, w, w);

  // Grid rings
  radarCtx.strokeStyle = 'rgba(46, 196, 182, 0.2)';
  radarCtx.lineWidth = 1;
  radarCtx.beginPath();
  radarCtx.arc(half, half, 28, 0, Math.PI * 2);
  radarCtx.arc(half, half, 54, 0, Math.PI * 2);
  radarCtx.stroke();

  const cos = Math.cos(me.yaw), sin = Math.sin(me.yaw);
  const radarPoint = (x, z) => {
    const dx = x - me.p.x, dz = z - me.p.z;
    return [half + (-dx * cos + dz * sin) * scale, half + (-dx * sin - dz * cos) * scale];
  };
  const waterFeatures = getWaterFeatures(currentMapKey);
  radarCtx.save();
  radarCtx.beginPath(); radarCtx.rect(0, 0, w, w); radarCtx.clip();
  radarCtx.fillStyle = 'rgba(35, 143, 183, .68)';
  radarCtx.strokeStyle = 'rgba(105, 218, 235, .88)';
  radarCtx.lineWidth = 1.2;
  for (const lake of waterFeatures.lakes) {
    const centerDistance = Math.hypot(lake.x - me.p.x, lake.z - me.p.z);
    if (centerDistance > lake.radius + 90) continue;
    radarCtx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const angle = i / 48 * Math.PI * 2;
      const roughness = 1 + lake.irregularity * (Math.sin(angle * 3 + lake.x) * 0.45 + Math.sin(angle * 5 + lake.z) * 0.35 + Math.sin(angle * 7) * 0.2);
      const [px, py] = radarPoint(lake.x + Math.cos(angle) * lake.radius * roughness, lake.z + Math.sin(angle) * lake.radius * roughness);
      if (i === 0) radarCtx.moveTo(px, py); else radarCtx.lineTo(px, py);
    }
    radarCtx.closePath(); radarCtx.fill(); radarCtx.stroke();
  }
  if (waterFeatures.river) {
    const river = waterFeatures.river;
    const near = river.points.some(([x, z]) => Math.hypot(x - me.p.x, z - me.p.z) < 230);
    if (near) {
      radarCtx.beginPath();
      river.points.forEach(([x, z], index) => {
        const [px, py] = radarPoint(x, z);
        if (index === 0) radarCtx.moveTo(px, py); else radarCtx.lineTo(px, py);
      });
      radarCtx.lineCap = 'round'; radarCtx.lineJoin = 'round';
      radarCtx.lineWidth = Math.max(3, river.channelWidth * scale * 1.25);
      radarCtx.strokeStyle = 'rgba(35, 143, 183, .76)';
      radarCtx.stroke();
      radarCtx.lineWidth = 1.2;
      radarCtx.strokeStyle = 'rgba(105, 218, 235, .9)';
      radarCtx.stroke();
    }
  }
  radarCtx.restore();
  for (const a of actors) {
    if (a === me || a.hp <= 0) continue;
    const dx = a.p.x - me.p.x;
    const dz = a.p.z - me.p.z;
    const rx = (-dx * cos + dz * sin) * scale;
    const ry = (-dx * sin - dz * cos) * scale;
    const px = THREE.MathUtils.clamp(half + rx, 6, w - 6);
    const py = THREE.MathUtils.clamp(half + ry, 6, w - 6);
    radarCtx.fillStyle = '#ff4d5a';
    radarCtx.beginPath();
    radarCtx.arc(px, py, 3.5, 0, Math.PI * 2);
    radarCtx.fill();
  }

  // Cyan diamonds mark the parked vehicles; clamping distant ones to the
  // radar edge gives the player a clear direction instead of making them
  // search the full 8 km map without a locator.
  for (const vehicle of world.vehicles || []) {
    if (vehicle.occupied) continue;
    const dx = vehicle.x - me.p.x, dz = vehicle.z - me.p.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 3600) continue;
    const rx = (-dx * cos + dz * sin) * scale;
    const ry = (-dx * sin - dz * cos) * scale;
    const px = THREE.MathUtils.clamp(half + rx, 7, w - 7);
    const py = THREE.MathUtils.clamp(half + ry, 7, w - 7);
    radarCtx.save();
    radarCtx.translate(px, py);
    radarCtx.rotate(Math.atan2(ry, rx));
    radarCtx.fillStyle = '#55f0d1';
    radarCtx.strokeStyle = '#062b2b';
    radarCtx.lineWidth = 1.5;
    radarCtx.beginPath();
    radarCtx.moveTo(0, -5);
    radarCtx.lineTo(4, 0);
    radarCtx.lineTo(0, 5);
    radarCtx.lineTo(-4, 0);
    radarCtx.closePath();
    radarCtx.fill();
    radarCtx.stroke();
    radarCtx.restore();
  }

  // Player arrow
  radarCtx.fillStyle = '#ff9f1c';
  radarCtx.beginPath();
  radarCtx.moveTo(half, half - 6);
  radarCtx.lineTo(half - 4.5, half + 5);
  radarCtx.lineTo(half + 4.5, half + 5);
  radarCtx.closePath();
  radarCtx.fill();
}

function updateScoreboard() {
  const rows = [...actors].sort((a, b) => b.kills - a.kills).map((a) =>
    `<div class="sb-row ${a === me ? 'me' : ''}"><span>${a.name}</span><span>${a.kills} K / ${a.deaths} D</span></div>`
  ).join('');
  $('sb-rows').innerHTML = rows;
}

function endMatch() {
  if (!running) return;
  running = false;
  firing = false;
  adsActive = false;
  $('scope-overlay').classList.remove('active');
  document.exitPointerLock?.();
  const top = [...actors].sort((a, b) => b.kills - a.kills);
  $('menu-msg').innerHTML = `<b>MATCH COMPLETE — WINNER: ${top[0].name.toUpperCase()} (${top[0].kills} KILLS)</b><br>` +
    top.map((a) => `${a.name}: ${a.kills}K / ${a.deaths}D`).join(' • ');
  $('btn-deploy').textContent = 'DEPLOY AGAIN';
  $('menu').classList.remove('hidden');
  $('hud').classList.add('hidden');
  $('touch-controls').classList.add('hidden');
}

function endBattleRoyale(winner) {
  if (!running) return;
  running = false; firing = false; adsActive = false;
  $('menu-msg').innerHTML = `<b>LAST OPERATOR STANDING: ${winner?.name.toUpperCase() || 'NO ONE'}</b><br>${actors.filter((a) => a.hp > 0).length} survivors remain.`;
  $('btn-deploy').textContent = 'DROP AGAIN'; $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); $('touch-controls').classList.add('hidden');
}

function endClashRound(winnerTeam) {
  if (!running) return;
  roundWins[winnerTeam]++;
  credits += 300 + me.kills * 100;
  if (roundWins[winnerTeam] >= 4) {
    running = false;
    $('menu-msg').innerHTML = `<b>CLASH SQUAD COMPLETE — ${winnerTeam === 0 ? 'YOUR TEAM' : 'ENEMY TEAM'} WINS ${roundWins[winnerTeam]}–${roundWins[1 - winnerTeam]}</b><br>Final credits: ${credits}.`;
    $('btn-deploy').textContent = 'PLAY AGAIN'; $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); $('touch-controls').classList.add('hidden');
    return;
  }
  roundNo++;
  for (const a of actors) { a.hp = 100; a.fuel = 100; a.dead = 0; a.ammo = WEAPONS.map((w) => w.mag); a.rel = 0; a.cool = 0; }
  roundBuyPending = true; buyClock = 7; roundPurchaseMade = false;
  $('shop-credits').textContent = `${credits} CREDITS`;
  $('shop-buy').disabled = false;
  $('round-shop').classList.remove('hidden');
  $('banner').textContent = `ROUND ${roundNo} · ${roundWins[0]}–${roundWins[1]} · +${300 + me.kills * 100} CREDITS`;
  bannerTimer = 2.6;
  me.kills = 0;
}

async function startMatch() {
  sound.unlock();
  running = false;
  firing = false;
  jetBtn = false;
  jumpRequested = false;
  stick = [0, 0];
  for (const code of Object.keys(keys)) delete keys[code];
  const mapKey = $('sel-map').value;
  currentMapKey = mapKey;
  gameMode = $('sel-mode').value;
  if (!['arena', 'battle-royale', 'clash-squad'].includes(gameMode)) {
    throw new Error(`Unsupported game mode: ${gameMode}`);
  }
  const quality = $('sel-quality').value;
  const atmo = $('sel-atmo').value;
  diff = +$('sel-diff').value;

  // Keep high-detail rendering sharp while scaling resolution for slower/mobile devices.
  const pixelRatio = quality === 'ultra' ? 2 : quality === 'high' ? 1.6 : 1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? Math.min(pixelRatio, 1.3) : pixelRatio));
  onResize();

  // Shadow map budget
  const smSize = quality === 'ultra' ? 2048 : quality === 'high' ? 1536 : 1024;
  sunLight.shadow.mapSize.set(smSize, smSize);

  // Clear previous arena
  for (const projectile of [...projectiles]) removeProjectile(projectile);
  if (world) scene.remove(world.mapGroup);
  if (skyDome) scene.remove(skyDome);
  actors.forEach((a) => scene.remove(a.root));
  fx.forEach((f) => scene.remove(f.mesh));
  actors = [];
  fx = [];

  if (gameMode === 'battle-royale') await loadTerrainElevation(mapKey);
  world = await buildCityMap(mapKey, scene, assets, quality, gameMode);
  physicsQueries?.dispose();
  physicsQueries = null;
  physicsMovingSolids = new Set([
    ...(world.vehicles || []).map((vehicle) => vehicle.solid),
    ...(world.doors || []).map((door) => door.solid)
  ]);
  try {
    physicsQueries = await PhysicsQueries.create(world.solids.filter((solid) => !physicsMovingSolids.has(solid)));
  } catch (error) {
    console.error('Rapier collision-query setup failed; using the built-in AABB fallback.', error);
  }
  const { cfg } = world;
  $('radar-label').textContent = cfg.label;

  // Lighting & Sky (try custom HDRI first, fallback to crisp procedural sky dome)
  sunLight.color.setHex(cfg.sunColor);
  sunLight.position.set(...cfg.sunPos);
  hemiLight.color.setHex(cfg.hemiSky);
  hemiLight.groundColor.setHex(cfg.hemiGround);
  scene.background = new THREE.Color(cfg.skyHorizon);
  scene.environment = null;
  // Aerial perspective separates the horizon while keeping the close
  // combat area crisp. The clear preset still has physically plausible distance
  // haze rather than an abrupt 8 km hard cutoff.
  const hazeStart = gameMode === 'battle-royale' ? (atmo === 'haze' ? 4400 : 5200) : (atmo === 'haze' ? 75 : 130);
  const hazeEnd = gameMode === 'battle-royale' ? (atmo === 'haze' ? 11800 : 13800) : (atmo === 'haze' ? 205 : 285);
  scene.fog = new THREE.Fog(cfg.fogColor, hazeStart, hazeEnd);
  // Contact-shadow quality remains scene-level; avoid broad shadow maps that
  // waste precision across the full 8 km map.
  sunLight.shadow.camera.left = gameMode === 'battle-royale' ? -105 : -52;
  sunLight.shadow.camera.right = gameMode === 'battle-royale' ? 105 : 52;
  sunLight.shadow.camera.top = gameMode === 'battle-royale' ? 105 : 52;
  sunLight.shadow.camera.bottom = gameMode === 'battle-royale' ? -105 : -52;
  sunLight.shadow.camera.updateProjectionMatrix();
  // Keep the shadow map aligned to a meaningful area and tune the light's
  // directional penumbra to the chosen device quality without changing scene
  // geometry or gameplay physics.
  sunLight.shadow.radius = quality === 'ultra' ? 2.8 : quality === 'high' ? 2.2 : 1.6;
  sunLight.shadow.normalBias = quality === 'ultra' ? 0.014 : quality === 'high' ? 0.018 : 0.024;
  sunLight.shadow.bias = quality === 'ultra' ? -0.00025 : -0.0004;
  sunLight.shadow.camera.far = gameMode === 'battle-royale' ? 360 : 190;
  sunLight.shadow.camera.updateProjectionMatrix();

  const hdriPath = gameMode === 'battle-royale' ? '/hdri/je_gray_park_1k.hdr' : `/hdri/${mapKey}.hdr`;
  const hasHDR = await assets.tryLoadHDRI(hdriPath, scene);
  skyDome = assets.createSkyDome(cfg.skyTop, cfg.skyMid, cfg.skyHorizon, sunLight.position.clone().normalize());
  if (!hasHDR) {
    scene.environment = skyDome.userData.environmentMap;
    scene.environmentIntensity = 0.55;
  }
  scene.add(skyDome);

  // Create mode-sized operator roster.
  roundNo = 1; roundWins = [0, 0]; credits = 500;
  roundBuyPending = false; buyClock = 0; roundPurchaseMade = false;
  me = createActor('You', '#2589ff', false, scene, assets);
  me.team = 0;
  actors.push(me);
  const names = [
    ['Arjun', '#2ec4b6'],
    ['Meera', '#e04f7b'],
    ['Kabir', '#4e79e6'],
    ['Zoya', '#64a844']
  ];
  const roster = gameMode === 'clash-squad' ? [...names, ['Ravi', '#f0a044'], ['Nila', '#ba76d4'], ['Dev', '#5fc4a0']] : gameMode === 'battle-royale' ? [...names, ['Ravi', '#f0a044'], ['Nila', '#ba76d4'], ['Dev', '#5fc4a0'], ['Isha', '#d9df6a'], ['Omar', '#47b3db'], ['Tara', '#ed8181'], ['Vikram', '#a0bd75'], ['Leela', '#bf9cf0'], ['Sam', '#81c8be'], ['Neel', '#f0a044'], ['Maya', '#dc7ba8'], ['Aadi', '#c58c5b'], ['Kiran', '#7a91ed'], ['Sana', '#8ab95a'], ['Rohan', '#e2a56d'], ['Ira', '#5fb5a0'], ['Manav', '#cc7693'], ['Anya', '#b5c466'], ['Farhan', '#799db8']] : names;
  const matchRoster = gameMode === 'battle-royale' ? roster.slice(0, 11) : roster;
  matchRoster.forEach(([name], i) => {
    const team = gameMode === 'clash-squad' ? (i >= 3 ? 1 : 0) : 1;
    const a = createActor(name, gameMode === 'clash-squad' && team === 0 ? '#2589ff' : '#e14545', true, scene, assets);
    a.team = team;
    actors.push(a);
  });
  actors.forEach(spawnActor);
  if (gameMode === 'clash-squad') {
    const buyIndex = +$('buy-weapon').value;
    const cost = [0, 400, 600, 350, 900, 200][buyIndex] || 0;
    if (credits >= cost) { credits -= cost; me.setWeapon(buyIndex); }
    $('round-shop').classList.add('hidden');
  }

  matchTime = gameMode === 'battle-royale' ? 480 : gameMode === 'clash-squad' ? 100 : 300;
  $('round-shop').classList.add('hidden');
  dropActive = gameMode === 'battle-royale'; dropTimer = 3.5; dropElapsed = 0; meDropped = false; dropLaneZ = 0; dropAnnounced = false; safeRadius = 5650; zoneClock = 0;
  if (gameMode === 'battle-royale' && world.aircraft) world.aircraft.position.x = -900;
  medkits = 0;
  $('medkit-count').textContent = '0';
  firstPerson = $('sel-camera')?.value === 'first';
  aimYaw = me.yaw;
  aimPitch = me.pitch;
  zoneMesh = world.border || null;
  if (dropActive) {
    const flightHeading = world.aircraft.userData.flightHeading;
    const rotateFlightOffset = (offset) => offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), flightHeading);
    actors.forEach((a, i) => {
      const across = (i % 6 - 2.5) * 1.45;
      const along = (Math.floor(i / 6) - 1.5) * 2.15;
      const cabinHeight = Math.min(1.25, Math.max(0.55, (world.aircraft.userData.boardingHeight || 2) * 0.18));
      a.boardOffset = rotateFlightOffset(new THREE.Vector3(across * 0.32, cabinHeight, along * 0.72));
      a.dropIndex = i;
      a.dropLaunched = false;
      a.dropDelay = 3.5 + (i === 0 ? Infinity : 0.35 + i * 0.16);
      a.p.copy(world.aircraft.position).add(a.boardOffset);
      a.root.visible = false;
      a.setAnimationState('idle');
      a.v.set(0, 0, 0);
      a.root.rotation.x = 0;
    });
    me.yaw = world.aircraft.userData.flightHeading;
    aimYaw = me.yaw;
    me.pitch = -0.28;
    aimPitch = me.pitch;
    const aircraftWorldPosition = world.aircraft.getWorldPosition(new THREE.Vector3());
    camera.position.copy(aircraftWorldPosition).add(new THREE.Vector3(0, 0.45, 0));
    camera.lookAt(camera.position.clone().add(dirOf(me.yaw, me.pitch)));
    showBanner('ON BOARD · DROP IN 4');
  }
  running = true;
  adsActive = false;
  $('menu').classList.add('hidden');
  $('hud').classList.remove('hidden');

  if (isTouch) {
    $('touch-controls').classList.remove('hidden');
    try {
      await document.documentElement.requestFullscreen?.();
      await screen.orientation?.lock?.('landscape');
    } catch (_) {}
  }
}

$('btn-deploy').onclick = async () => {
  const button = $('btn-deploy');
  const requestedMode = $('sel-mode').value;
  button.disabled = true;
  button.textContent = requestedMode === 'battle-royale' ? 'BUILDING DROP ZONE…' : 'LOADING MATCH…';
  $('menu-msg').textContent = 'Preparing terrain, lighting and match roster…';
  try {
    await startMatch();
  } catch (error) {
    console.error('Match launch failed:', error);
    running = false;
    dropActive = false;
    $('menu').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('menu-msg').textContent = `Match load error: ${error?.message || 'unknown error'}. You can retry from this screen.`;
  } finally {
    button.disabled = false;
    if (!running) button.textContent = requestedMode === 'battle-royale' ? 'BOARD AIRCRAFT' : requestedMode === 'clash-squad' ? 'ENTER CLASH SQUAD' : 'DEPLOY TO ARENA';
  }
};

// Keyboard & Mouse controls
window.addEventListener('keydown', (e) => {
  keys[e.code] = 1;
  if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (!running || !me) return;
  if (e.code === 'KeyR') reload(me);
  if (e.code === 'KeyE' && !e.repeat) interact();
  if (e.code === 'KeyH' && !e.repeat) useMedkit();
  if (e.code === 'KeyC' && !e.repeat) me.setPose(me.pose === 'crouch' ? 'stand' : 'crouch');
  if (e.code === 'KeyZ' && !e.repeat) me.setPose(me.pose === 'prone' ? 'stand' : 'prone');
  if (e.code === 'KeyX' && !e.repeat) me.setPose(me.pose === 'sit' ? 'stand' : 'sit');
  if (e.code === 'KeyV' && !e.repeat && !dropActive) jumpRequested = true;
  if (e.code === 'Tab') {
    updateScoreboard();
    $('scoreboard').classList.remove('hidden');
  }
  const wi = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
  if (wi >= 0) {
    const slotOrder = [0, 3, 5, 1, 2, 4];
    selectWeapon(slotOrder[wi]);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = 0;
  if (e.code === 'Tab') $('scoreboard').classList.add('hidden');
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

const turn = (dx, dy, sens) => {
  if (!me) return;
  const mult = adsActive ? 0.48 : 1.0;
  aimYaw -= dx * sens * mult;
  aimPitch = THREE.MathUtils.clamp(aimPitch - dy * sens * mult, -1.2, 1.2);
};

window.addEventListener('mousemove', (e) => {
  if (running && document.pointerLockElement === canvas) {
    turn(e.movementX, e.movementY, 0.00185);
  }
});

canvas.addEventListener('pointerdown', (e) => {
  if (!running) return;
  if (e.pointerType === 'mouse') {
    if (document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
      return;
    }
    if (e.button === 0) firing = true;
    if (e.button === 2) adsActive = true;
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  const [x, y] = mapTouchCoords(e);
  const vw = isPortraitMobile.matches ? window.innerHeight : window.innerWidth;
  if (x < vw * 0.5) {
    joy = { id: e.pointerId, x, y };
    Object.assign($('joy-base').style, { display: 'block', left: `${x - 56}px`, top: `${y - 56}px` });
  } else {
    look = { id: e.pointerId, x, y };
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!running) return;
  const [x, y] = mapTouchCoords(e);
  if (joy && e.pointerId === joy.id) {
    const dx = THREE.MathUtils.clamp((x - joy.x) / 44, -1, 1);
    const dy = THREE.MathUtils.clamp((joy.y - y) / 44, -1, 1);
    stick = [dx, dy];
    $('joy-knob').style.transform = `translate(${dx * 34}px, ${-dy * 34}px)`;
  }
  if (look && e.pointerId === look.id) {
    turn(x - look.x, y - look.y, 0.0035);
    look.x = x;
    look.y = y;
  }
});

const onPointerUp = (e) => {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) firing = false;
    if (e.button === 2) adsActive = false;
  }
  if (joy && e.pointerId === joy.id) {
    joy = null;
    stick = [0, 0];
    $('joy-base').style.display = 'none';
    $('joy-knob').style.transform = 'translate(0,0)';
  }
  if (look && e.pointerId === look.id) look = null;
};
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('pointercancel', onPointerUp);

const bindTouchHold = (id, on, off) => {
  const b = $(id);
  b.onpointerdown = (e) => { e.stopPropagation(); b.setPointerCapture(e.pointerId); on(); };
  b.onpointerup = b.onpointercancel = () => off && off();
};
$('btn-crouch').onclick = () => me?.setPose(me.pose === 'crouch' ? 'stand' : 'crouch');
$('btn-prone').onclick = () => me?.setPose(me.pose === 'prone' ? 'stand' : 'prone');
$('btn-sit').onclick = () => me?.setPose(me.pose === 'sit' ? 'stand' : 'sit');
$('loot-prompt').onclick = () => interact();
$('backpack-readout').onclick = () => useMedkit();
const selectWeapon = (index) => {
  if (!me || (gameMode === 'battle-royale' && !me.ownedWeapons[index])) {
    if (me) showBanner('LOOT THAT WEAPON FIRST');
    return;
  }
  me.setWeapon(index);
  me.rel = 0;
  me.cool = 0.12;
};
$('weapon-slots').querySelectorAll('[data-w]').forEach((button) => {
  button.addEventListener('click', (event) => { event.stopPropagation(); selectWeapon(+button.dataset.w); });
});
$('btn-more-weapons').onclick = () => {
  $('extra-weapons').classList.toggle('hidden');
  $('btn-more-weapons').setAttribute('aria-expanded', String(!$('extra-weapons').classList.contains('hidden')));
};
$('btn-more-touch').onclick = () => {
  $('btn-more-weapons').click();
  const expanded = $('touch-controls').classList.toggle('extra-actions');
  $('btn-more-touch').setAttribute('aria-expanded', String(expanded));
};
$('shop-buy').onclick = () => {
  if (!running || !roundBuyPending || roundPurchaseMade) return;
  const idx = +$('shop-weapon').value;
  const price = [0, 400, 600, 350, 900, 200][idx] || 0;
  if (credits < price) { $('shop-credits').textContent = `NEED ${price} · HAVE ${credits}`; return; }
  credits -= price;
  me.setWeapon(idx);
  me.ammo[idx] = WEAPONS[idx].mag;
  roundPurchaseMade = true;
  $('shop-credits').textContent = `${credits} CREDITS · PURCHASED`;
  $('shop-buy').disabled = true;
};
bindTouchHold('btn-fire', () => (firing = true), () => (firing = false));
bindTouchHold('btn-jet', () => (jetBtn = true), () => (jetBtn = false));
bindTouchHold('btn-sprint', () => { sprinting = true; $('btn-sprint').classList.add('active'); }, () => { sprinting = false; $('btn-sprint').classList.remove('active'); });
bindTouchHold('btn-jump', () => { jumpRequested = true; });
bindTouchHold('btn-ads', () => (adsActive = !adsActive));
bindTouchHold('btn-reload', () => me && reload(me));
bindTouchHold('btn-loot', () => interact());
const desktopSprint = $('desktop-sprint');
desktopSprint.onpointerdown = (event) => {
  event.preventDefault();
  desktopSprint.setPointerCapture(event.pointerId);
  sprinting = true;
  desktopSprint.classList.add('active');
};
desktopSprint.onpointerup = desktopSprint.onpointercancel = () => {
  sprinting = false;
  desktopSprint.classList.remove('active');
};

// Fixed-step simulation
function stepSim(dt) {
  matchTime -= dt;
  if (matchTime <= 0) return endMatch();

  for (const door of world?.doors || []) {
    door.angle += (door.target - door.angle) * Math.min(1, dt * 8);
    if (Math.abs(door.target - door.angle) < 0.01) door.angle = door.target;
    door.pivot.rotation.y = door.angle;
    const shouldBlock = Math.abs(door.angle) < 0.72;
    const blocked = world.solids.includes(door.solid);
    if (shouldBlock && !blocked) world.solids.push(door.solid);
    if (!shouldBlock && blocked) world.solids.splice(world.solids.indexOf(door.solid), 1);
  }

  if (physicsQueries && projectiles.length) {
    physicsQueries.step(dt);
    for (const projectile of [...projectiles]) {
      projectile.age += dt;
      const current = physicsQueries.projectilePosition(projectile.id, new THREE.Vector3());
      if (!current) { removeProjectile(projectile); continue; }
      const travel = current.clone().sub(projectile.previous);
      const length = travel.length();
      let impactDistance = length;
      let victim = null;
      if (length > 1e-5) {
        const direction = travel.multiplyScalar(1 / length);
        impactDistance = rayWorld(projectile.previous, direction, length);
        for (const actor of actors) {
          if (actor === projectile.owner || actor.hp <= 0 || (gameMode === 'clash-squad' && actor.team === projectile.owner.team)) continue;
          const hit = slab(projectile.previous, direction, actorBox(actor), impactDistance);
          if (hit < impactDistance) { impactDistance = hit; victim = actor; }
        }
        const floor = terrainSurfaceHeight(current.x, current.z, gameMode === 'battle-royale', currentMapKey);
        if (current.y <= floor) impactDistance = Math.min(impactDistance, length);
        if (impactDistance < length - 1e-4 || current.y <= floor || projectile.age > 8) {
          const impact = projectile.previous.clone().addScaledVector(direction, Math.min(length, impactDistance));
          detonateProjectile(projectile, impact);
          continue;
        }
        projectile.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      }
      projectile.previous.copy(current);
      projectile.mesh.position.copy(current);
      if (projectile.age > 8) detonateProjectile(projectile, current);
    }
  }

  if (dropActive) {
    dropElapsed += dt;
    if (world.aircraft) {
      world.aircraft.position.x += dt * 42;
      if (world.aircraft.position.x > 4050) world.aircraft.position.x = -3950;
    }
    if (dropTimer > 0) {
      dropTimer -= dt;
      if (dropTimer <= 0) showBanner('DROP NOW · SPACE TO DIVE');
      actors.forEach((a) => {
        if (a.hp > 0 && !a.dropLaunched) {
          a.p.copy(world.aircraft.position).add(a.boardOffset);
          a.yaw = world.aircraft.userData.flightHeading;
          a.animateAction(dt, 0, false, false, false);
        }
      });
      if (dropTimer > 0) return;
    }
    if (!dropAnnounced) {
      $('banner').textContent = '';
      bannerTimer = 0;
      dropAnnounced = true;
    }
    actors.forEach((a) => {
      if (a.hp <= 0) return;
      if (a === me) {
        if (!meDropped) {
          const lateral = (keys.KeyD | 0) - (keys.KeyA | 0) + stick[0];
          dropLaneZ = THREE.MathUtils.clamp(dropLaneZ + lateral * dt * 4, -3850, 3850);
          a.p.copy(world.aircraft.position).add(a.boardOffset);
          a.p.z += dropLaneZ;
          if (!keys.Space && !jumpRequested) {
            a.animateAction(dt, Math.abs(lateral) * 0.5, false, false, false);
            return;
          }
          meDropped = true;
          a.dropLaunched = true;
          a.root.visible = true;
          a.p.copy(world.aircraft.position).add(new THREE.Vector3(0, 14, -30).applyAxisAngle(new THREE.Vector3(0, 1, 0), world.aircraft.userData.flightHeading));
          a.setAnimationState(null);
          a.v.set(16 * Math.sin(world.aircraft.userData.flightHeading), -4, 16 * Math.cos(world.aircraft.userData.flightHeading));
          jumpRequested = false;
          showBanner('DIVE - STEER WITH WASD');
        }
        const side = (keys.KeyD | 0) - (keys.KeyA | 0) + stick[0];
        const forward = (keys.KeyW | 0) - (keys.KeyS | 0) + stick[1];
        const length = Math.max(1, Math.hypot(side, forward));
        a.p.x = THREE.MathUtils.clamp(a.p.x + forward / length * dt * 26, -3980, 3980);
        a.p.z = THREE.MathUtils.clamp(a.p.z + side / length * dt * 26, -3980, 3980);
      } else {
        if (!a.dropLaunched && dropElapsed >= a.dropDelay) {
          a.dropLaunched = true;
          a.root.visible = true;
          a.p.copy(world.aircraft.position).add(new THREE.Vector3(0, 14, -30 + (a.dropIndex - 5) * 1.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), world.aircraft.userData.flightHeading));
          a.setAnimationState(null);
          const row = (a.dropIndex || 0) - 11.5;
          a.v.set(16 * Math.sin(world.aircraft.userData.flightHeading), -4, 16 * Math.cos(world.aircraft.userData.flightHeading) + row * 0.7);
        }
        if (!a.dropLaunched) {
          a.p.copy(world.aircraft.position).add(a.boardOffset);
          a.yaw = world.aircraft.userData.flightHeading;
          a.animateAction(dt, 0, false, false, false);
          return;
        }
        a.p.x = THREE.MathUtils.clamp(a.p.x + a.v.x * dt, -3980, 3980);
        a.p.z = THREE.MathUtils.clamp(a.p.z + a.v.z * dt, -3980, 3980);
      }
      a.v.y = Math.max(a.v.y - dt * 3.5, a === me && keys.Space ? -28 : -12);
      a.p.addScaledVector(a.v, dt);
      const floorY = terrainSurfaceHeight(a.p.x, a.p.z, gameMode === 'battle-royale', currentMapKey);
      if (a.p.y <= floorY) {
        a.p.y = floorY; a.v.y = 0; a.v.x = 0; a.v.z = 0;
        a.dropLaunched = true;
        if (a === me) a.setAnimationState(null);
      }
      a.firePose = Math.max(0, (a.firePose || 0) - dt);
      a.animateAction(dt, Math.hypot(a.v.x, a.v.z), a.p.y <= floorY + 0.02, false, a.firePose > 0);
    });
    if (meDropped && me?.p.y <= terrainSurfaceHeight(me.p.x, me.p.z, true, currentMapKey) + 0.02) {
      dropActive = false;
      for (const actor of actors) {
        if (!actor.dropLaunched && actor !== me) {
          actor.dropLaunched = true;
          actor.setAnimationState(null);
          actor.v.set(18, -4, 0);
        }
      }
      showBanner('LANDED · FIND WEAPONS');
    }
  }
  if (gameMode === 'battle-royale' && world?.battleRoyale) {
    zoneClock += dt;
    if (zoneClock > 22 && safeRadius > 24) safeRadius = Math.max(24, safeRadius - dt * 10.1);
    if (zoneMesh) { zoneMesh.scale.set(safeRadius / 5650, 1, safeRadius / 5650); zoneMesh.material.opacity = 0.13; }
  }
  if (gameMode === 'clash-squad' && roundBuyPending) {
    buyClock -= dt;
    $('banner').textContent = `BUY PHASE · ${Math.max(0, Math.ceil(buyClock))}s · ${credits} CREDITS`;
    if (buyClock <= 0) {
      roundBuyPending = false;
      actors.forEach(spawnActor);
      $('round-shop').classList.add('hidden');
    }
    else return;
  }

  for (const a of actors) {
    if (a.hp <= 0) {
      if (a.dead <= 0 && (gameMode === 'battle-royale' || gameMode === 'clash-squad')) {
        a.root.visible = false;
        continue;
      }
      a.dead = Math.max(0, a.dead - dt);
      a.animateAction(dt, 0, false, false, false, false);
      a.root.rotation.x = Math.max(-1.55, a.root.rotation.x - dt * 5);
      if (a.dead <= 0 && gameMode !== 'battle-royale' && gameMode !== 'clash-squad') spawnActor(a);
      continue;
    }
    a.cool = Math.max(0, a.cool - dt);
    refreshActorWaterDepth(a, dt);
    if (a.rel > 0) {
      a.rel -= dt;
      if (a.rel <= 0) {
        a.rel = 0;
        a.ammo[a.w] = WEAPONS[a.w].mag;
      }
    }

    if (dropActive) {
      // Airborne operators are controlled by the aircraft drop simulation above.
    } else if (a.vehicle) {
      driveVehicle(a, dt);
    } else if (a.isBot) {
      stepBot(a, dt);
    } else {
      let ix = (keys.KeyD | 0) - (keys.KeyA | 0) + stick[0];
      let iz = (keys.KeyW | 0) - (keys.KeyS | 0) + stick[1];
      const mag = Math.max(1, Math.hypot(ix, iz));
      ix /= mag; iz /= mag;
      const sprintActive = (keys.ShiftLeft || keys.ShiftRight || sprinting) && a.pose === 'stand';
      const spd = sprintActive ? 10.2 : 6.2;
      $('btn-sprint').classList.toggle('active', Boolean(sprintActive));
      desktopSprint.classList.toggle('active', Boolean(sprintActive));
      const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw);
      moveActor(a, dt, (iz * sn - ix * cs) * spd, (iz * cs + ix * sn) * spd, !!(keys.Space || jetBtn));

      if (firing) {
        const d = dirOf(a.yaw, a.pitch);
        let t = rayWorld(camera.position, d);
        for (const e of actors) if (e !== a && e.hp > 0) t = slab(camera.position, d, actorBox(e), t);
        const aimPt = camera.position.clone().addScaledVector(d, t);
        const muzzle = a.p.clone().add(new THREE.Vector3(0, 1.48, 0));
        shoot(a, aimPt.sub(muzzle).normalize());
      }
    }

    if (gameMode === 'battle-royale' && !dropActive && Math.hypot(a.p.x, a.p.z) > safeRadius) damage(a, null, dt * 5.5);

    // Medkit pickups
    for (const pk of world.pickups) {
      if (pk.loot) continue;
      if (pk.t <= 0 && Math.hypot(a.p.x - pk.m.position.x, a.p.z - pk.m.position.z) < 1.8 && Math.abs(a.p.y - pk.y) < 2.8) {
        a.hp = Math.min(100, a.hp + 50);
        pk.t = 12;
      }
    }
  }

  for (const pk of world.pickups) {
    pk.t = Math.max(0, pk.t - dt);
    pk.m.visible = pk.t <= 0;
    if (pk.marker) pk.marker.visible = pk.t <= 0;
    pk.m.rotation.y += dt * 2.2;
  }
}

// Main Render Loop
let prevTime = performance.now();
let acc = 0;
let fpsFrames = 0;
let fpsClock = prevTime;
let e2eFrameTime = 0;

renderer.setAnimationLoop(() => {
  const now = performance.now();
  if (isE2ETest && now - e2eFrameTime < 500) return;
  if (isE2ETest) e2eFrameTime = now;
  const dt = Math.min(0.1, (now - prevTime) / 1000);
  prevTime = now;

  fpsFrames++;
  if (now - fpsClock >= 500) {
    $('fps-badge').textContent = `${Math.round((fpsFrames * 1000) / (now - fpsClock))} FPS`;
    fpsFrames = 0;
    fpsClock = now;
  }

  if (running) {
    acc += dt;
    while (acc >= 1 / 60 && running) {
      stepSim(1 / 60);
      acc -= 1 / 60;
    }
  }

  // Update VFX
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.life -= dt;
    if (f.vel) {
      f.mesh.position.addScaledVector(f.vel, dt);
      f.vel.y -= 9.8 * dt;
    }
    if (f.mesh.material?.opacity !== undefined) {
      f.mesh.material.opacity = Math.max(0, f.life / f.maxLife);
    }
    if (f.life <= 0) {
      scene.remove(f.mesh);
      f.mesh.geometry?.dispose?.();
      f.mesh.material?.dispose?.();
      fx.splice(i, 1);
    }
  }

  // Sync actor transforms, camera & HUD
  if (me) {
    const aimEase = 1 - Math.exp(-dt * 24);
    const yawDelta = THREE.MathUtils.euclideanModulo(aimYaw - me.yaw + Math.PI, Math.PI * 2) - Math.PI;
    me.yaw += yawDelta * aimEase;
    me.pitch += (aimPitch - me.pitch) * aimEase;
    for (const a of actors) {
      a.root.position.set(a.p.x, a.p.y + (a.bob || 0) + waterActorSurfaceLift(a.waterDepth || 0), a.p.z);
      a.root.rotation.y = a.yaw;
    }
    const buildingCullSq = gameMode === 'battle-royale' ? 3500 * 3500 : 1200 * 1200;
    for (const building of world.buildings || []) {
      const dx = building.group.position.x - camera.position.x;
      const dz = building.group.position.z - camera.position.z;
      building.group.visible = dx * dx + dz * dz < buildingCullSq;
      const bounds = building.group.userData.interiorBounds;
      if (bounds && me && building.setInteriorMode) {
        const dxPlayer = me.p.x - bounds.position.x;
        const dzPlayer = me.p.z - bounds.position.z;
        const c = Math.cos(bounds.yaw), s = Math.sin(bounds.yaw);
        const localX = dxPlayer * c - dzPlayer * s;
        const localZ = dxPlayer * s + dzPlayer * c;
        const inside = Math.abs(localX) < bounds.width * 0.5 - 0.12
          && Math.abs(localZ) < bounds.depth * 0.5 - 0.12
          && me.p.y >= bounds.position.y - 0.25
          && me.p.y <= bounds.position.y + bounds.height + 0.2;
        building.setInteriorMode(inside || building.doors?.some((door) => door.open));
      }
    }

    const wCfg = WEAPONS[me.w];
    const targetFov = adsActive ? wCfg.adsFov : 64;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 14);
      camera.updateProjectionMatrix();
    }

    const showScope = adsActive && !!wCfg.scope;
    $('scope-overlay').classList.toggle('active', showScope);
    const boardingCamera = gameMode === 'battle-royale' && dropActive && !meDropped;
    // The cargo GLB is an exterior airframe without a finished interior. Keep
    // the boarding view at the operator eye and hide the third-person body so
    // it cannot appear outside the fuselage while the aircraft is opaque.
    me.root.visible = !showScope && !boardingCamera && !firstPerson;

    const d = dirOf(me.yaw, me.pitch);
    const head = me.root.position.clone().add(new THREE.Vector3(0, me.vehicle ? 1.05 : 1.78, 0));
    if (boardingCamera && world.aircraft) {
      // Board at a stable low fuselage anchor. The aircraft bounds include its
      // wide wings, so their center sits on top of the wing instead of inside
      // the body. Per-operator staging slots also reach the wing.
      camera.position.copy(world.aircraft.getWorldPosition(new THREE.Vector3()));
      camera.position.y += 0.45;
    } else if (showScope || firstPerson) {
      camera.position.copy(head);
    } else {
      const right = new THREE.Vector3(-Math.cos(me.yaw), 0, Math.sin(me.yaw));
      const dist = me.vehicle ? 8.5 : adsActive ? 2.1 : 5.0;
      const want = head.clone().addScaledVector(right, 0.72).addScaledVector(d, -dist);
      const off = want.sub(head);
      const len = off.length();
      off.normalize();
      const safeDist = Math.max(0.35, rayWorld(head, off, len) - 0.3);
      camera.position.copy(head).addScaledVector(off, safeDist);
    }

    // Recoil and blast shake should not add frame-by-frame camera jitter while aiming.
    shake = Math.max(0, shake - dt * 4.5);
    camera.lookAt(camera.position.clone().add(d));
    if (skyDome) skyDome.position.copy(camera.position);

    // HUD updates
    const hp = Math.max(0, Math.ceil(me.hp));
    const jet = Math.max(0, Math.ceil(me.fuel));
    $('hp-fill').style.width = `${hp}%`;
    $('hp-val').textContent = hp;
    $('jet-fill').style.width = `${jet}%`;
    $('jet-val').textContent = jet;

    $('weapon-name').textContent = wCfg.name;
    $('btn-jump').classList.toggle('drop-action', dropActive);
    $('btn-jump').setAttribute('aria-label', dropActive ? 'Drop from aircraft' : 'Jump');
    $('btn-jump').title = dropActive ? 'Drop from aircraft' : 'Jump';
    const dropPrompt = $('drop-prompt');
    dropPrompt.classList.toggle('hidden', !dropActive || meDropped);
    dropPrompt.textContent = dropTimer > 0
      ? `✈ IN FLIGHT · DROP IN ${Math.ceil(dropTimer)}`
      : `↓ DROP NOW · ${isTouch ? 'TAP ↓' : 'SPACE'}`;
    $('ammo-cur').textContent = me.rel > 0 ? 'RELOADING' : me.ammo[me.w];
    $('ammo-max').textContent = wCfg.mag;
    document.querySelectorAll('#weapon-slots [data-w]').forEach((el) => {
      const weaponIndex = +el.dataset.w;
      const owned = gameMode !== 'battle-royale' || me.ownedWeapons[weaponIndex];
      el.classList.toggle('active', weaponIndex === me.w);
      el.disabled = !owned;
      el.title = owned ? WEAPONS[weaponIndex].name : 'Find this weapon on the map first';
      el.setAttribute('aria-label', el.title);
    });

    $('match-kills').textContent = gameMode === 'clash-squad' ? `R${roundNo} · ${roundWins[0]}–${roundWins[1]} · ${credits} CR` : gameMode === 'battle-royale' ? `${actors.filter((a) => a.hp > 0).length} ALIVE` : `${me.kills} / 15 KILLS`;
    const vehicle = nearestVehicle(me);
    const door = me.vehicle ? null : nearestDoor(me);
    const loot = me.vehicle ? null : door || (vehicle ? null : nearestLoot(me));
    const showInteract = !!(me.vehicle || vehicle || loot);
    $('loot-prompt').classList.toggle('hidden', !showInteract);
    if (me.vehicle) {
      $('loot-prompt').textContent = `EXIT VEHICLE - ${isTouch ? 'TAP' : 'E'}`;
      $('btn-loot').textContent = '↗';
      $('btn-loot').title = 'Exit vehicle';
      $('btn-loot').classList.remove('hidden');
    } else if (vehicle) {
      $('loot-prompt').textContent = `DRIVE VEHICLE - ${isTouch ? 'TAP' : 'E'}`;
      $('btn-loot').textContent = '↗';
      $('btn-loot').title = 'Enter vehicle';
      $('btn-loot').classList.remove('hidden');
    } else if (loot) {
      $('loot-prompt').textContent = door ? `${door.open ? 'CLOSE' : 'OPEN'} DOOR - ${isTouch ? 'TAP' : 'E'}`
        : loot.kind === 'medkit' ? `PICK UP MEDKIT - ${isTouch ? 'TAP' : 'E'}`
          : `PICK UP ${WEAPONS[loot.weapon ?? 0].name} - ${isTouch ? 'TAP' : 'E'}`;
      $('btn-loot').textContent = door ? '▣' : '＋';
      $('btn-loot').title = door ? (door.open ? 'Close door' : 'Open door') : `Pick up ${loot.kind === 'medkit' ? 'medkit' : WEAPONS[loot.weapon ?? 0].name}`;
      $('btn-loot').classList.remove('hidden');
    } else $('btn-loot').classList.add('hidden');
    $('medkit-count').textContent = medkits;
    $('weapon-count').textContent = `${me.ownedWeapons.filter(Boolean).length}/${WEAPONS.length}`;
    const mins = Math.floor(Math.max(0, matchTime) / 60);
    const secs = String(Math.floor(Math.max(0, matchTime) % 60)).padStart(2, '0');
    $('match-timer').textContent = `${mins}:${secs}`;

    hitMarker = Math.max(0, hitMarker - dt);
    $('hit-x').style.opacity = hitMarker > 0 ? 1 : 0;
    $('hit-x').style.transform = hitMarker > 0.52 ? 'scale(1.5)' : 'scale(1)';

    hurt = Math.max(0, hurt - dt * 1.6);
    $('hurt-overlay').style.opacity = hurt;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) $('banner').textContent = '';
    }

    drawRadar();
  }

  // Battle Royale foliage uses three separate instanced mesh groups. Switch
  // the active group each frame using the gameplay camera; metadata alone is
  // not treated as an LOD implementation.
  world?.mapGroup?.userData?.updateFoliageLOD?.(camera);
  if (!isE2ENoRender) renderer.render(scene, camera);
});

// Narrow, read-only test surface. Only exists on the Vite development server
// when Playwright explicitly opts in; it is never included in production.
if (isE2ETest) {
  window.__GAME_TEST__ = {
    isRunning() { return running; },
    setAnimationState(state) { me?.setAnimationState(state); },
    setKeys(next) { for (const code of Object.keys(keys)) delete keys[code]; Object.assign(keys, next || {}); },
    setFiring(value) { firing = Boolean(value); },
    setPlayerPosition(x, z) { if (!me) return false; me.p.set(x, terrainSurfaceHeight(x, z, true, currentMapKey), z); me.v.set(0, 0, 0); me.waterProbeClock = 0; me.waterProbePosition = null; me.root.position.copy(me.p); me.root.updateMatrixWorld(true); return true; },
    landPlayerAt(x, z) { if (!me) return false; dropActive = false; meDropped = true; me.root.visible = true; me.p.set(x, terrainSurfaceHeight(x, z, true, currentMapKey), z); me.v.set(0, 0, 0); me.waterProbeClock = 0; me.waterProbePosition = null; me.root.position.copy(me.p); me.root.updateMatrixWorld(true); return true; },
    environmentAt(x, z) { const water = waterAt(x, z, currentMapKey); return { terrainY: terrainSurfaceHeight(x, z, true, currentMapKey), terrainHeight: terrainHeight(x, z, true, currentMapKey), water: water ? { level: water.level, depth: Math.max(0, water.level - terrainHeight(x, z, true, currentMapKey)) } : null }; },
    snapshot() {
      if (!world) return { running, mode: gameMode, worldReady: false };
      const aircraftBox = world.aircraft ? new THREE.Box3().setFromObject(world.aircraft) : null;
      const terrainMesh = scene.getObjectByName(`${currentMapKey}:8km-terrain`);
      const terrainMaterial = Array.isArray(terrainMesh?.material) ? terrainMesh.material[0] : terrainMesh?.material;
      const rigBoneWorld = (name) => { const bone = me.rig?.bones?.[name]?.bone; return bone ? bone.getWorldPosition(new THREE.Vector3()).toArray() : null; };
      const rigDiagnostics = me.rig ? {
        animationMode: me.animationMode,
        leftUpperLegQuaternion: me.rig.bones['UpperLeg.L']?.bone.quaternion.toArray() || null,
        rightUpperLegQuaternion: me.rig.bones['UpperLeg.R']?.bone.quaternion.toArray() || null,
        leftFootWorld: rigBoneWorld('Bip01_L_Foot'), rightFootWorld: rigBoneWorld('Bip01_R_Foot'),
        rightHandWorld: rigBoneWorld('Bip01_R_Hand'),
        weaponMountWorld: me.weaponMount?.getWorldPosition(new THREE.Vector3()).toArray() || null,
        weaponSocketParent: me.weaponMount?.parent?.name || null,
        weaponSocketQuality: me.weaponMount?.userData?.socketQuality || 'UNVERIFIED',
        offhandGripVerified: Boolean(me.weaponMount?.userData?.offhandGripVerified)
      } : null;
      const terrainDiagnostics = terrainMesh ? {
        vertexCount: terrainMesh.geometry?.attributes?.position?.count || 0,
        diffuseMap: terrainMaterial?.map?.image ? { width: terrainMaterial.map.image.width, height: terrainMaterial.map.image.height, repeat: terrainMaterial.map.repeat.toArray() } : null,
        normalMap: Boolean(terrainMaterial?.normalMap?.image),
        roughnessMap: Boolean(terrainMaterial?.roughnessMap?.image),
        vertexColors: Boolean(terrainMaterial?.vertexColors),
        materialType: terrainMaterial?.type || null
      } : null;
      let handMountDistance = null;
      if (me?.rig && me.weaponMount) {
        const hand = me.rig.bones['Hand.R']?.bone;
        if (hand) {
          me.root.updateMatrixWorld(true);
          const handPosition = hand.getWorldPosition(new THREE.Vector3());
          const mountPosition = me.weaponMount.getWorldPosition(new THREE.Vector3());
          handMountDistance = handPosition.distanceTo(mountPosition);
        }
      }
      return {
        running,
        mode: gameMode,
        mapKey: currentMapKey,
        worldReady: true,
        terrain: terrainDiagnostics,
        foliageLODCounts: world.mapGroup?.userData?.foliageLodGroups?.map((set) => set.reduce((sum, mesh) => sum + mesh.count, 0)) || [],
        grassInstanceCounts: world.mapGroup?.children?.filter((object) => object.userData?.geometryQuality === 'procedural-crossed-blade-grass').map((mesh) => mesh.count) || [],
        dropActive,
        meDropped,
        firstPerson,
        player: me ? {
          position: me.p.toArray(), rootPosition: me.root.position.toArray(), velocity: me.v.toArray(), visible: me.root.visible, yaw: me.yaw,
          grounded: Boolean(me.grounded), waterDepth: me.waterDepth || 0, waterSpeedFactor: me.lastMoveWaterSpeed ?? 1, hp: me.hp, fuel: me.fuel, ammo: [...me.ammo], weaponIndex: me.w, reloadTimer: me.rel, pose: me.pose, rig: rigDiagnostics, vehicle: me.vehicle ? { type: me.vehicle.type || me.vehicle.name || 'occupied', position: me.vehicle.position?.toArray?.() || null } : null,
          animationMode: me.animationMode,
          actorQuality: me.modelDiagnostics?.qualityStatus || 'UNVERIFIED',
          weaponSocketQuality: me.weaponMount?.userData?.socketQuality || 'UNVERIFIED',
          offhandGripVerified: me.weaponMount?.userData?.offhandGripVerified ?? false,
          animationState: me.animationState || 'idle',
          activeClipName: me.activeClipName,
          animationClock: me.animationClock,
          legTrackNames: me.legTrackNames,
          activeTrackNames: me.activeTrackNames,
          legPose: me.rig ? ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R'].map((key) => me.rig.bones[key]?.bone.quaternion.toArray() || null) : null,
          animationFailure: me.animationFailure,
          modelDiagnostics: me.modelDiagnostics,
          weaponAssetDiagnostics: me.weaponMeshes.map((mesh) => ({ ...mesh.userData.assetDiagnostics })),
          rigControls: me.rig ? Object.keys(me.rig.bones).filter((key) => key.includes('.')) : [],
          weaponSocketName: me.weaponSocketName,
          weaponMountIsHandChild: Boolean(me.rig?.bones['Hand.R']?.bone && me.weaponMount?.parent === me.rig.bones['Hand.R'].bone),
          handMountDistance
        } : null,
        camera: camera.position.toArray(),
        aircraftBounds: aircraftBox ? { min: aircraftBox.min.toArray(), max: aircraftBox.max.toArray() } : null,
        aircraftPosition: world.aircraft ? world.aircraft.getWorldPosition(new THREE.Vector3()).toArray() : null,
        aircraftRotationY: world.aircraft?.rotation.y ?? null,
        aircraftForward: world.aircraft ? world.aircraft.getWorldDirection(new THREE.Vector3()).toArray() : null,
        aircraftFlightHeading: world.aircraft?.userData?.flightHeading ?? null,
        worldSolids: world.solids.map((solid) => ({ aabb: [...solid], center: solid.center || null, half: solid.half || null, yaw: solid.yaw ?? null })),
        vehicles: (world.vehicles || []).map((vehicle) => ({
          x: vehicle.x, z: vehicle.z, yaw: vehicle.yaw, speed: vehicle.speed,
          occupied: vehicle.occupied, id: vehicle.id || null, type: vehicle.type || vehicle.name || 'vehicle',
          assetSource: vehicle.assetSource || null, lodCount: vehicle.lodCount || 0,
          wheelPivotCount: vehicle.wheels?.length || 0, steeringPivotCount: vehicle.steering?.length || 0,
          doorPivotCount: vehicle.doors?.length || 0, assetLodDistances: vehicle.assetLodDistances || []
        })),
        pickups: (world.pickups || []).map((pickup) => ({ x: pickup.m?.position.x ?? pickup.x, y: pickup.m?.position.y ?? pickup.y, z: pickup.m?.position.z ?? pickup.z, t: pickup.t, kind: pickup.kind || (pickup.loot ? 'weapon' : 'medkit'), weapon: pickup.weapon ?? null })),
        buildings: (world.buildings || []).map((building) => ({
          type: building.type,
          position: building.group.position.toArray(),
          yaw: building.group.rotation.y,
          footprint: building.footprint,
          solids: building.solids.map((solid) => ({ aabb: [...solid], center: solid.center || null, half: solid.half || null, yaw: solid.yaw ?? null })),
          doors: building.doors.map((door) => ({ open: door.open, solidIndex: building.solids.indexOf(door.solid), x: door.x, z: door.z })),
          lootAnchors: building.lootAnchors
        }))
      };
    },
    returnToMenu() {
      running = false;
      dropActive = false;
      firing = false;
      document.exitPointerLock?.();
      $('menu').classList.remove('hidden');
      $('hud').classList.add('hidden');
      $('touch-controls').classList.add('hidden');
    }
  };
}
