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
  await page.locator('#sel-quality').selectOption(quality);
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
