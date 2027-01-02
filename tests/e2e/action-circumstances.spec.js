import { test, expect } from '@playwright/test';

const evidence = (testInfo, name, data) => testInfo.attach(name, {
  body: Buffer.from(JSON.stringify(data, null, 2)), contentType: 'application/json'
});

async function start(page, map = 'hyderabad', mode = 'arena', quality = 'medium', launchWait = 12000) {
  const errors = [], consoleErrors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(`${m.text()} @ ${JSON.stringify(m.location())}`); });
  page.on('requestfailed', r => errors.push(`request failed ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  await page.goto('/?e2e=1&noRender=1');
  await expect(page.locator('#menu')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME_TEST__))).toBe(true);
  await page.locator(`[data-mode="${mode}"]`).click();
  await page.locator('#sel-map').selectOption(map);
  await page.locator('#sel-quality').selectOption(quality,{force:true});
  await page.locator('#btn-deploy').click();
  await page.waitForTimeout(12000);
  if (await page.locator('#menu').isVisible()) throw new Error(`Match launch failed. menu=${await page.locator('#menu-msg').textContent()} errors=${errors.join('\n')}`);
  await expect(page.locator('#menu')).toBeHidden({ timeout: 1000 });
  await expect(page.locator('#hud')).toBeVisible();
  return { errors, consoleErrors };
}
const snap = page => page.evaluate(() => window.__GAME_TEST__.snapshot());
const place = (page, x, z) => page.evaluate(([x,z]) => window.__GAME_TEST__.setPlayerPosition(x,z), [x,z]);
const landAt = (page, x, z) => page.evaluate(([x,z]) => window.__GAME_TEST__.landPlayerAt(x,z), [x,z]);
const keys = (page, value) => page.evaluate(value => window.__GAME_TEST__.setKeys(value), value);
const wait = (page, ms=1800) => page.waitForTimeout(ms);
function finite(v, label) { expect(v, `${label} vector`).toHaveLength(3); for (const n of v) expect(Number.isFinite(n), `${label} finite`).toBe(true); }

test('human locomotion: idle, walk, sprint, jump and land on dry terrain', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page);
  await place(page,-3000,3000); await keys(page,{}); await wait(page);
  const idle = await snap(page); finite(idle.player.position,'idle position'); finite(idle.player.velocity,'idle velocity'); expect(idle.player.hp).toBeGreaterThan(0);
  await keys(page,{KeyW:1}); await wait(page,2200); const walk = await snap(page);
  const walkDist = Math.hypot(walk.player.position[0]-idle.player.position[0],walk.player.position[2]-idle.player.position[2]);
  expect(walkDist,'W should translate actor, not only animate legs').toBeGreaterThan(1.2); finite(walk.player.position,'walk');
  expect(walk.player.rig?.animationMode,'player should use a driven rig, not bind pose').not.toBe('bind-pose');
  const idleLeg = idle.player.rig?.leftUpperLegQuaternion, walkLeg = walk.player.rig?.leftUpperLegQuaternion;
  expect(idleLeg && walkLeg,'rig should expose left leg pose for QA').toBeTruthy();
  expect(Math.max(...idleLeg.map((v,i)=>Math.abs(v-walkLeg[i]))),'walking should alter leg joint pose').toBeGreaterThan(0.02);
  expect(walk.player.rig?.weaponSocketParent,'rifle should be parented to hand socket').toMatch(/Hand/i);
  expect(walk.player.rig?.weaponMountWorld,'weapon mount world transform').toHaveLength(3);
  await keys(page,{KeyW:1,ShiftLeft:1}); await wait(page,2200); const sprint = await snap(page);
  const sprintDist = Math.hypot(sprint.player.position[0]-walk.player.position[0],sprint.player.position[2]-walk.player.position[2]);
  expect(sprintDist,'sprint should be faster than walk').toBeGreaterThan(walkDist*1.15); finite(sprint.player.position,'sprint');
  await keys(page,{Space:1}); await wait(page,900); const jump = await snap(page); finite(jump.player.position,'jump');
  expect(jump.player.position[1],'jump should raise actor').toBeGreaterThan(sprint.player.position[1]+0.1);
  await keys(page,{}); await wait(page,2200); const landed = await snap(page); finite(landed.player.position,'landed');
  await evidence(test.info(),'action-land-walk-sprint-jump',{idle,walk,sprint,jump,landed,consoleErrors}); expect(errors).toEqual([]);
});

test('water: river sample, movement and recovery remain finite and alive; ground PBR maps are active', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale');
  const land = await page.evaluate(() => window.__GAME_TEST__.environmentAt(-3000,3000));
  const river = await page.evaluate(() => window.__GAME_TEST__.environmentAt(-2800,-340));
  const terrain = (await snap(page)).terrain;
  expect(land.water,'dry land sample').toBeNull(); expect(river.water,'Musi river sample').not.toBeNull();
  expect(Number.isFinite(river.water.level)).toBe(true); expect(Number.isFinite(river.water.depth)).toBe(true);
  expect(terrain?.diffuseMap,'ground PBR diffuse image attached').not.toBeNull(); expect(terrain.normalMap,'ground normal map active').toBe(true);
  expect(terrain.roughnessMap,'ground roughness map active').toBe(true); expect(terrain.vertexColors,'regional biome tint remains').toBe(true);
  await landAt(page,-3000,3000); const dryStart = await snap(page); await keys(page,{KeyW:1}); await wait(page,1600); const dryWalk = await snap(page); await keys(page,{});
  const dryDistance = Math.hypot(dryWalk.player.position[0]-dryStart.player.position[0],dryWalk.player.position[2]-dryStart.player.position[2]);
  await landAt(page,-2800,-340); const waterStart = await snap(page); await keys(page,{KeyW:1}); await wait(page,1600); const wet = await snap(page);
  const waterDistance = Math.hypot(wet.player.position[0]-waterStart.player.position[0],wet.player.position[2]-waterStart.player.position[2]);
  expect(wet.player.waterSpeedFactor, 'water movement must use the swim speed modifier').toBeLessThan(1);
  expect(waterDistance,'swimming should still move the actor').toBeGreaterThan(0.4); expect(waterDistance,'water locomotion should be slower than land walking').toBeLessThan(dryDistance*0.9);
  finite(wet.player.position,'water position'); finite(wet.player.velocity,'water velocity'); expect(wet.player.hp).toBeGreaterThan(0);
  expect(wet.player.waterDepth,'actor should report water depth after entering river').toBeGreaterThan(0.55);
  expect(wet.player.animationState,'water locomotion should switch to swim action').toBe('swim');
  expect(wet.player.rootPosition[1],'swimmer should lift toward water surface rather than sink below terrain').toBeGreaterThan(wet.player.position[1]);
  expect(wet.camera[1],'camera should track lifted swimmer head above the body').toBeGreaterThan(wet.player.rootPosition[1]+1.5);
  await keys(page,{}); await landAt(page,-3000,3000); await wait(page,1200); const recovered = await snap(page);
  finite(recovered.player.position,'recovery position'); expect(recovered.player.hp).toBeGreaterThan(0);
  await evidence(test.info(),'action-water-transition',{land,river,terrain,dryStart,dryWalk,waterStart,wet,recovered,consoleErrors}); expect(errors).toEqual([]);
});

test('weapon fire, reload and switch preserve valid ammo and player state', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page); await place(page,-3000,3000); const before = await snap(page);
  await page.locator('#btn-fire').hover(); await page.mouse.down(); await wait(page,800); await page.mouse.up(); const fired = await snap(page);
  expect(fired.player.ammo[0]).toBeLessThan(before.player.ammo[0],'holding Fire should actually consume ammunition');
  await page.keyboard.press('R'); await wait(page,2800); const reloaded = await snap(page);
  expect(reloaded.player.ammo[0]).toBeGreaterThanOrEqual(fired.player.ammo[0]);
  await page.keyboard.press('2'); await wait(page,500); const swapped = await snap(page);
  expect(swapped.player.weaponIndex).toBe(3); finite(swapped.player.position,'weapon state');
  await evidence(test.info(),'action-weapon-fire-reload-switch',{before,fired,reloaded,swapped,consoleErrors}); expect(errors).toEqual([]);
});

test('vehicle enter, accelerate, move and exit restore player control', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale');
  const initial = await snap(page); expect(initial.vehicles.length,'map spawns drivable vehicles').toBeGreaterThan(0);
  const utility = initial.vehicles.find(v => v.id === 'utility');
  expect(utility, 'Hyderabad should spawn the authored military utility vehicle').toBeTruthy();
  expect(utility.assetSource, 'vehicle must load from the Cloudinary CC0 source').toBe('cloudinary-tevy-cc0');
  expect(utility.lodCount, 'all three authored utility LODs must load').toBe(3);
  expect(utility.wheelPivotCount, 'all four wheel pivots must be available').toBe(4);
  expect(utility.steeringPivotCount, 'both front steering pivots must be available').toBe(2);
  expect(utility.doorPivotCount, 'all four door pivots must be available').toBe(4);
  expect(utility.assetLodDistances).toEqual([0,115,270]);
  const vehicle = initial.vehicles.find(v => !v.occupied); expect(vehicle).toBeTruthy();
  await landAt(page,vehicle.x+2.8,vehicle.z); await page.keyboard.press('E'); await wait(page,500); const seated = await snap(page);
  expect(seated.player.vehicle,'E should enter nearby vehicle').not.toBeNull();
  expect(seated.vehicles.find(v => Math.abs(v.x-vehicle.x)<0.1 && Math.abs(v.z-vehicle.z)<0.1)?.occupied).toBe(true);
  await keys(page,{KeyW:1}); await wait(page,1800); await keys(page,{}); const moving = await snap(page);
  const driven = moving.vehicles.find(v => v.occupied); expect(driven).toBeTruthy();
  expect(Math.hypot(driven.x-vehicle.x,driven.z-vehicle.z),'W should move vehicle').toBeGreaterThan(1);
  await page.keyboard.press('E'); await wait(page,500); const exited = await snap(page);
  expect(exited.player.vehicle).toBeNull(); expect(exited.player.visible).toBe(true); finite(exited.player.position,'vehicle exit');
  await evidence(test.info(),'action-vehicle-enter-drive-exit',{initial,seated,moving,exited,consoleErrors}); expect(errors).toEqual([]);
});

test('interaction: nearby building door toggles open and closed through E', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale');
  const initial = await snap(page); const building = initial.buildings.find(b => b.doors.length); expect(building,'map should have doors').toBeTruthy();
  const door = building.doors[0]; await landAt(page,door.x,door.z); const before = await snap(page);
  await page.keyboard.press('E'); await wait(page,350); const opened = await snap(page);
  const match = s => s.buildings.find(b => b.type === building.type && Math.hypot(b.position[0]-building.position[0],b.position[2]-building.position[2])<0.1).doors[0];
  expect(match(opened).open).not.toBe(match(before).open);
  await page.keyboard.press('E'); await wait(page,350); const closed = await snap(page); expect(match(closed).open).toBe(match(before).open);
  await evidence(test.info(),'action-door-open-close',{before,opened,closed,consoleErrors}); expect(errors).toEqual([]);
});

test('graphics quality High builds foliage/grass LOD meshes without runtime errors', async ({ page }) => {
  test.skip(process.env.NIGHTLY !== 'true', 'High-density world construction is reserved for scheduled graphics/performance regression.');
  test.setTimeout(240000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  const { errors: networkErrors } = await start(page,'hyderabad','battle-royale','high',180000);
  const state = await snap(page); expect(state.foliageLODCounts).toHaveLength(3);
  expect(state.foliageLODCounts.every(n => n > 0),'near/mid/far canopy batches populated').toBe(true);
  expect(state.grassInstanceCounts.length).toBeGreaterThan(0); expect(state.grassInstanceCounts.every(n => n > 0),'crossed grass instances populated').toBe(true);
  finite(state.player.position,'High quality player'); await evidence(test.info(),'graphics-high-quality-lod',{state,errors,networkErrors}); expect(errors).toEqual([]);
});

test('directional control: backward, strafe and diagonal movement remain responsive and normalized', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page); await landAt(page,-3000,3000);
  const startState = await snap(page); await keys(page,{KeyS:1}); await wait(page,1400); const backward = await snap(page); await keys(page,{});
  const backDelta = [backward.player.position[0]-startState.player.position[0],backward.player.position[2]-startState.player.position[2]];
  expect(Math.hypot(...backDelta),'backward key should translate actor').toBeGreaterThan(0.25);
  await landAt(page,-3000,3000); const strafeStart = await snap(page); await keys(page,{KeyD:1}); await wait(page,1400); const strafe = await snap(page); await keys(page,{});
  expect(Math.hypot(strafe.player.position[0]-strafeStart.player.position[0],strafe.player.position[2]-strafeStart.player.position[2]),'strafe should translate actor').toBeGreaterThan(0.25);
  await landAt(page,-3000,3000); const diagStart = await snap(page); await keys(page,{KeyW:1,KeyD:1}); await wait(page,1400); const diagonal = await snap(page); await keys(page,{});
  const diagDistance = Math.hypot(diagonal.player.position[0]-diagStart.player.position[0],diagonal.player.position[2]-diagStart.player.position[2]);
  await landAt(page,-3000,3000); const cardinalStart = await snap(page); await keys(page,{KeyW:1}); await wait(page,1400); const cardinal = await snap(page);
  const cardinalDistance = Math.hypot(cardinal.player.position[0]-cardinalStart.player.position[0],cardinal.player.position[2]-cardinalStart.player.position[2]);
  expect(diagDistance,'diagonal should move but not exceed normalized cardinal speed').toBeGreaterThan(0.25);
  expect(diagDistance).toBeLessThan(cardinalDistance*1.55);
  for (const state of [backward,strafe,diagonal,cardinal]) { finite(state.player.position,'directional movement'); finite(state.player.velocity,'directional velocity'); expect(state.player.hp).toBeGreaterThan(0); }
  await evidence(test.info(),'action-directional-control',{startState,backward,strafe,diagStart,diagonal,cardinalStart,cardinal,errors,consoleErrors}); expect(errors).toEqual([]);
});


test('interaction range: distant E cannot toggle a door; approaching enables interaction', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale'); const initial = await snap(page);
  const building = initial.buildings.find(b => b.doors.length); expect(building).toBeTruthy(); const door = building.doors[0];
  await landAt(page,door.x+35,door.z+35); const distantBefore = await snap(page); await page.keyboard.press('E'); await wait(page,350); const distantAfter = await snap(page);
  const findDoor = s => s.buildings.find(b => b.type===building.type && Math.hypot(b.position[0]-building.position[0],b.position[2]-building.position[2])<0.1).doors[0];
  expect(findDoor(distantAfter).open,'out-of-range interaction must not affect door').toBe(findDoor(distantBefore).open);
  await landAt(page,door.x,door.z); await page.keyboard.press('E'); await wait(page,350); const near = await snap(page);
  expect(findDoor(near).open,'interaction should work within range').not.toBe(findDoor(distantAfter).open);
  await evidence(test.info(),'action-interaction-range',{distantBefore,distantAfter,near,errors,consoleErrors}); expect(errors).toEqual([]);
});


test.describe('mobile touch control regression', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('touch movement, sprint, jump and fire controls respond in portrait layout', async ({ page }) => {
    test.setTimeout(240000); const { errors, consoleErrors } = await start(page,'hyderabad','arena','medium');
    await expect(page.locator('#touch-controls')).toBeVisible(); await landAt(page,-3000,3000);
    const startState = await snap(page);
    await keys(page,{KeyW:1}); await wait(page,900); await keys(page,{}); const walked = await snap(page);
    expect(Math.hypot(walked.player.position[0]-startState.player.position[0],walked.player.position[2]-startState.player.position[2]),'walking should translate the actor in portrait/mobile viewport').toBeGreaterThan(0.1);
    await page.locator('#btn-sprint').tap(); await page.locator('#btn-jump').tap(); await page.locator('#btn-fire').tap(); await wait(page,900);
    const after = await snap(page); finite(after.player.position,'mobile action position'); expect(after.player.hp).toBeGreaterThan(0); expect(after.player.ammo[0]).toBeLessThanOrEqual(startState.player.ammo[0]);
    await page.screenshot({path:'test-results/mobile-portrait-gameplay.png'});
    await evidence(test.info(),'mobile-touch-action-state',{startState,after,errors,consoleErrors}); expect(errors).toEqual([]);
  });
});


test('character stances and aim toggle enter and recover from crouch, prone, sit and ADS', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page); await landAt(page,-3000,3000);
  const stand = await snap(page); expect(stand.player.pose).toBe('stand');
  await page.keyboard.press('C'); await wait(page,450); const crouch = await snap(page); expect(crouch.player.pose).toBe('crouch');
  await page.keyboard.press('Z'); await wait(page,450); const prone = await snap(page); expect(prone.player.pose).toBe('prone');
  await page.keyboard.press('X'); await wait(page,450); const sit = await snap(page); expect(sit.player.pose).toBe('sit');
  await page.keyboard.press('X'); await wait(page,450); const recovered = await snap(page); expect(recovered.player.pose).toBe('stand');
  expect(recovered.player.position.every(Number.isFinite)).toBe(true); expect(recovered.player.hp).toBeGreaterThan(0);
  await evidence(test.info(),'action-character-stances',{stand,crouch,prone,sit,recovered,errors,consoleErrors}); expect(errors).toEqual([]);
});


test('jetpack: thrust raises actor, consumes fuel and recovers after release', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page); await landAt(page,-3000,3000);
  const grounded = await snap(page); expect(grounded.player.fuel).toBeGreaterThan(20);
  await keys(page,{Space:1}); await wait(page,1300); const thrust = await snap(page); await keys(page,{});
  expect(thrust.player.position[1],'jetpack thrust should lift player above starting height').toBeGreaterThan(grounded.player.position[1]+0.25);
  expect(thrust.player.fuel,'jetpack thrust should consume fuel').toBeLessThan(grounded.player.fuel);
  await wait(page,2200); const recovered = await snap(page); finite(recovered.player.position,'jetpack recovery'); expect(recovered.player.hp).toBeGreaterThan(0);
  await evidence(test.info(),'action-jetpack-thrust-recovery',{grounded,thrust,recovered,errors,consoleErrors}); expect(errors).toEqual([]);
});



test('loot interaction: nearby weapon pickup unlocks its slot and supplies ammunition', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale'); const before = await snap(page);
  const doors = before.buildings.flatMap(b => b.doors); const pickup = before.pickups.find(p => p.kind === 'weapon' && p.weapon !== 0 && p.weapon !== before.player.weaponIndex && doors.every(d => Math.hypot(p.x-d.x,p.z-d.z)>5)); expect(pickup,'map should provide a weapon loot pickup').toBeTruthy();
  await landAt(page,pickup.x,pickup.z); await page.keyboard.press('E'); await wait(page,450); const after = await snap(page);
  expect(after.player.ammo[pickup.weapon],'loot should supply magazine ammo').toBeGreaterThan(0);
  expect(after.player.weaponIndex,'looted weapon should become selected').toBe(pickup.weapon);
  await evidence(test.info(),'action-loot-pickup',{before,pickup,after,errors,consoleErrors}); expect(errors).toEqual([]);
});


test('vehicle steering: right and left inputs change heading in the correct direction', async ({ page }) => {
  test.setTimeout(180000);
  const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale');
  const initial = await snap(page);
  const vehicle = initial.vehicles.find(v => !v.occupied);
  expect(vehicle,'map must contain an unoccupied vehicle').toBeTruthy();
  await landAt(page,vehicle.x+2.8,vehicle.z);
  await page.keyboard.press('E'); await wait(page,500);
  const seated = await snap(page);
  expect(seated.player.vehicle).not.toBeNull();

  await keys(page,{KeyW:1}); await wait(page,1500);
  await keys(page,{KeyW:1,KeyD:1}); await wait(page,1200);
  await keys(page,{}); const right = await snap(page);
  const rightVehicle = right.vehicles.find(v => v.occupied);
  expect(rightVehicle).toBeTruthy();
  expect(rightVehicle.yaw,'right steer must produce positive yaw from forward (+Z)').toBeGreaterThan(seated.vehicles.find(v=>v.occupied)?.yaw ?? vehicle.yaw);

  await keys(page,{KeyW:1}); await wait(page,900);
  const beforeLeft = await snap(page);
  await keys(page,{KeyW:1,KeyA:1}); await wait(page,1200);
  await keys(page,{}); const left = await snap(page);
  const leftVehicle = left.vehicles.find(v => v.occupied);
  expect(leftVehicle.yaw,'left steer must reduce heading relative to pre-left yaw').toBeLessThan(beforeLeft.vehicles.find(v=>v.occupied).yaw);

  await evidence(test.info(),'vehicle-steering-direction',{initial,seated,right,beforeLeft,left,consoleErrors});
  expect(errors).toEqual([]);
});