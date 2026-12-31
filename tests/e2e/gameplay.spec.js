import { test, expect } from '@playwright/test';

async function openGame(page) {
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await page.goto('/?e2e=1');
  await expect(page.locator('#menu')).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!window.__GAME_TEST__)).toBe(true);
  return runtimeErrors;
}

async function launch(page, mode, map = 'hyderabad', camera = 'third') {
  await page.locator(`[data-mode="${mode}"]`).click();
  await page.locator('#sel-map').selectOption(map);
  if (camera !== 'third') {
    const settings = page.locator('.advanced-settings');
    if (!(await settings.evaluate((element) => element.open))) await settings.locator('summary').click();
    await page.locator('#sel-camera').selectOption(camera);
  }
  await page.locator('#btn-deploy').click();
  await expect(page.locator('#menu')).toBeHidden({ timeout: 150_000 }).catch(async () => { throw new Error(`Match launch failed: ${await page.locator('#menu-msg').textContent()}`); });
  await expect(page.locator('#hud')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__GAME_TEST__.isRunning())).toBe(true);
  await expect.poll(async () => page.evaluate(() => {
    const mode = window.__GAME_TEST__.snapshot().player?.animationMode;
    return mode && mode !== 'loading';
  }), { timeout: 60_000 }).toBe(true);
  return page.evaluate(() => window.__GAME_TEST__.snapshot());
}

test('all menu modes start and can be relaunched without stale match state', async ({ page }) => {
  test.setTimeout(360_000);
  const errors = await openGame(page);
  for (const mode of ['arena', 'clash-squad', 'battle-royale']) {
    const snapshot = await launch(page, mode);
    expect(snapshot.mode).toBe(mode);
    expect(snapshot.worldReady).toBe(true);
    expect(snapshot.player, `${mode}: player spawn exists`).not.toBeNull();
    expect(['authored', 'procedural-rig'], `${mode}: model has a driven full-body rig: ${JSON.stringify(snapshot.player)}`).toContain(snapshot.player.animationMode);
    expect(snapshot.player.weaponMountIsHandChild, `${mode}: weapon mount is parented to the right hand`).toBe(true);
    expect(snapshot.player.modelDiagnostics.qualityStatus, `${mode}: low-baseline operator art must not be reported as visually verified`).toBe('UNVERIFIED_LOW_BASELINE');
    expect(snapshot.player.actorQuality, `${mode}: character remains explicitly unverified as final art`).toBe('UNVERIFIED_LOW_BASELINE');
    expect(snapshot.player.weaponSocketQuality, `${mode}: low-baseline weapon hand alignment must remain unverified`).toBe('UNVERIFIED_LOW_BASELINE_HAND_ALIGNMENT');
    expect(snapshot.player.offhandGripVerified, `${mode}: no unsupported claim of verified offhand grip`).toBe(false);
    expect(snapshot.player.weaponAssetDiagnostics, `${mode}: all weapons expose explicit asset/fallback diagnostics`).toHaveLength(6);
    for (const weapon of snapshot.player.weaponAssetDiagnostics) {
      expect(weapon.weaponId, `${mode}: weapon diagnostic has catalog id`).toBeTruthy();
      expect(weapon.expectedAsset, `${mode}: weapon diagnostic declares expected authored asset`).toBeTruthy();
      expect(['loading-authored', 'authored-model-loaded', 'procedural-fallback'], `${mode}: known asset state for ${weapon.weaponId}`).toContain(weapon.status);
      if (weapon.fallbackActive) expect(weapon.qualityStatus).toBe('UNVERIFIED_BLOCKOUT');
    }
    expect(snapshot.player.handMountDistance, `${mode}: weapon mount stays near the right hand`).toBeLessThan(0.16);
    if (mode === 'arena') {
      await page.evaluate(() => window.__GAME_TEST__.setAnimationState('walk'));
      await expect.poll(async () => page.evaluate(() => window.__GAME_TEST__.snapshot().player.animationState)).toBe('walk');
      await page.waitForTimeout(1_200);
      const walkingPlayer = await page.evaluate(() => window.__GAME_TEST__.snapshot().player);
      const legPoseChanged = walkingPlayer.legPose.some((joint, index) => joint && snapshot.player.legPose[index]
        && joint.some((value, component) => Math.abs(value - snapshot.player.legPose[index][component]) > 0.015));
      expect(legPoseChanged, `thigh or shin bones must change pose during walk clip playback: ${JSON.stringify(walkingPlayer)}`).toBe(true);
    }
    const spawnCollision = snapshot.worldSolids.find((solid) => capsuleHitsAabb(snapshot.player.position, 0.42, 1.8, solid));
    expect(spawnCollision, `${mode}: player spawn overlaps a solid`).toBeUndefined();
    await page.evaluate(() => window.__GAME_TEST__.returnToMenu());
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('#hud')).toBeHidden();
  }
  expect(errors).toEqual([]);
});

function capsuleHitsAabb(position, radius, height, box) {
  if (box.center && box.half && box.yaw !== null) {
    const dx = position[0] - box.center[0], dz = position[2] - box.center[2];
    const c = Math.cos(box.yaw), s = Math.sin(box.yaw);
    const localX = dx * c - dz * s, localZ = dx * s + dz * c;
    return Math.abs(localX) < box.half[0] + radius
      && position[1] + height > box.center[1] - box.half[1]
      && position[1] < box.center[1] + box.half[1]
      && Math.abs(localZ) < box.half[2] + radius;
  }
  const bounds = box.aabb || box;
  return position[0] + radius > bounds[0] && position[0] - radius < bounds[3]
    && position[1] + height > bounds[1] && position[1] < bounds[4]
    && position[2] + radius > bounds[2] && position[2] - radius < bounds[5];
}

function verifyPlacedBuildings(buildings, city) {
  const failures = [];
  let doorCount = 0;
  for (const [index, building] of buildings.entries()) {
    const [cx, cy, cz] = building.position;
    const { width, depth } = building.footprint;
    for (const door of building.doors) {
      doorCount++;
      // Door leaves are stored outside the static building shell. A closed
      // leaf is excluded from this open-path sweep.
      const activeSolids = building.solids;
      const c = Math.cos(building.yaw), s = Math.sin(building.yaw);
      for (let localZ = depth / 2 + 0.65; localZ >= depth / 2 - 0.65; localZ -= 0.1) {
        const worldPosition = [cx + s * localZ, cy, cz + c * localZ];
        if (activeSolids.some((box) => capsuleHitsAabb(worldPosition, 0.4, 1.8, box))) {
          failures.push(`${city} building ${index} ${building.type}: doorway capsule sweep is blocked`);
          break;
        }
      }
    }
    for (const loot of building.lootAnchors) {
      const p = [loot.x, loot.y, loot.z];
      const radius = 0.28, height = 0.55;
      if (building.solids.some((box) => capsuleHitsAabb(p, radius, height, box))) {
        failures.push(`${city} building ${index} ${building.type}: loot overlaps a building/furniture collider`);
      }
    }
  }
  expect(doorCount, `${city}: expected a door on every placed building`).toBeGreaterThan(0);
  expect(failures, failures.slice(0, 12).join('\n')).toEqual([]);
}

test('all placed buildings in every city have clear doors and reachable loot', async ({ page }) => {
  test.setTimeout(360_000);
  await openGame(page);
  for (const city of ['hyderabad', 'mumbai', 'bengaluru', 'delhi']) {
    const snapshot = await launch(page, 'battle-royale', city, 'third');
    expect(snapshot.buildings.length, `${city} building placements`).toBeGreaterThan(0);
    verifyPlacedBuildings(snapshot.buildings, city);
    if (city === 'hyderabad') {
      await page.screenshot({ path: 'test-results/hyderabad-runtime.png' });
      const initialPlane = snapshot.aircraftBounds;
      expect(initialPlane, 'aircraft bounds are available during boarding').not.toBeNull();
      expect(snapshot.aircraftRotationY, 'rendered aircraft orientation follows its route heading').toBeCloseTo(snapshot.aircraftFlightHeading, 4);
      expect(snapshot.aircraftForward[0], 'aircraft nose points along +X route direction, not sideways').toBeGreaterThan(0.99);
      expect(Math.abs(snapshot.aircraftForward[2]), 'aircraft forward axis has negligible sideways component').toBeLessThan(0.01);
      expect(snapshot.dropActive).toBe(true);
      expect(snapshot.meDropped).toBe(false);
      expect(snapshot.player.visible, 'operator must not render outside the exterior-only airframe').toBe(false);
      for (let axis = 0; axis < 3; axis++) {
        expect(snapshot.player.position[axis]).toBeGreaterThanOrEqual(initialPlane.min[axis] - 0.5);
        expect(snapshot.player.position[axis]).toBeLessThanOrEqual(initialPlane.max[axis] + 0.5);
        expect(snapshot.camera[axis], `boarding camera axis ${axis} stays inside aircraft bounds`).toBeGreaterThanOrEqual(initialPlane.min[axis]);
        expect(snapshot.camera[axis], `boarding camera axis ${axis} stays inside aircraft bounds`).toBeLessThanOrEqual(initialPlane.max[axis]);
      }
      expect(Math.abs(snapshot.camera[1] - snapshot.aircraftPosition[1]), 'boarding camera stays below the wing plane').toBeLessThan(0.6);
    }
    await page.evaluate(() => window.__GAME_TEST__.returnToMenu());
  }
});
