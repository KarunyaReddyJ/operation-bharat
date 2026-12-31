import { test, expect } from '@playwright/test';

test('authored character, animation bank, and every catalog weapon load in runtime without silent fallbacks', async ({ page }) => {
  test.setTimeout(180_000);
  const pageErrors = [];
  const failedAssetResponses = [];
  const failedRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('response', (response) => {
    if (/\/(models|hdri)\//i.test(response.url()) && response.status() >= 400) {
      failedAssetResponses.push({ url: response.url(), status: response.status() });
    }
  });
  page.on('requestfailed', (request) => {
    if (/\/(models|hdri)\//i.test(request.url())) {
      failedRequests.push({ url: request.url(), error: request.failure()?.errorText || 'request failed' });
    }
  });

  await page.goto('/?e2e=1');
  await expect(page.locator('#menu')).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!window.__GAME_TEST__)).toBe(true);
  await page.locator('[data-mode="arena"]').click();
  await page.locator('#sel-map').selectOption('hyderabad');
  await page.locator('#btn-deploy').click();
  await expect(page.locator('#menu')).toBeHidden({ timeout: 150_000 }).catch(async () => { throw new Error(`Match launch failed: ${await page.locator('#menu-msg').textContent()}`); });
  await expect(page.locator('#hud')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__GAME_TEST__.isRunning())).toBe(true);

  // Asset requests and GLTF parsing are asynchronous. Wait for every catalog
  // weapon to leave its loading state; don't accept a fallback as a load pass.
  await expect.poll(async () => page.evaluate(() => {
    const diagnostics = window.__GAME_TEST__.snapshot().player?.weaponAssetDiagnostics || [];
    return diagnostics.length === 6 && diagnostics.every((asset) => asset.status !== 'loading-authored');
  }), { timeout: 60_000 }).toBe(true);
  await page.waitForTimeout(1_000);

  const snapshot = await page.evaluate(() => window.__GAME_TEST__.snapshot());
  await page.screenshot({ path: 'test-results/authored-assets-runtime.png' });
  expect(snapshot.player.modelDiagnostics.loadStatus, 'authored character GLB must load; blockout is not accepted').toBe('loaded');
  expect(snapshot.player.animationMode, 'authored retargeted clips must be active; bind pose/procedural substitute is not accepted').toBe('authored');
  expect(snapshot.player.activeClipName, 'runtime must select a real clip').toBeTruthy();
  expect(snapshot.player.weaponAssetDiagnostics).toHaveLength(6);
  for (const weapon of snapshot.player.weaponAssetDiagnostics) {
    expect(weapon.status, `${weapon.weaponId}: authored GLB should load without procedural fallback`).toBe('authored-model-loaded');
    expect(weapon.fallbackActive, `${weapon.weaponId}: fallback must not replace the authored model`).toBe(false);
    expect(weapon.meshCount, `${weapon.weaponId}: loaded asset should expose mesh diagnostics`).toBeGreaterThan(0);
  }
  expect(failedAssetResponses, 'no local model/HDR request may return HTTP error').toEqual([]);
  expect(failedRequests, 'no local model/HDR request may fail').toEqual([]);
  expect(pageErrors, 'no uncaught browser runtime errors during asset load').toEqual([]);
});


test('rendered graphics smoke: real renderer submits world geometry and captures gameplay views', async ({ page }) => {
  test.setTimeout(240_000);
  const pageErrors = [], failedRequests = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), failure: request.failure()?.errorText }));
  await page.goto('/?e2e=1');
  await expect(page.locator('#menu')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME_TEST__))).toBe(true);
  await page.locator('[data-mode="battle-royale"]').click();
  await page.locator('#sel-map').selectOption('hyderabad');
  await page.locator('#sel-quality').selectOption('high',{force:true});
  await page.locator('#btn-deploy').click();
  await expect(page.locator('#menu')).toBeHidden({ timeout: 150_000 });
  await expect(page.locator('#hud')).toBeVisible();
  await page.waitForTimeout(3500);
  const first = await page.evaluate(() => window.__GAME_TEST__.snapshot());
  const firstShot = await page.screenshot({ path: 'test-results/graphics-high-gameplay-start.png', fullPage: false });
  const canvas = await page.locator('#game-canvas').evaluate(el => ({ width: el.width, height: el.height, visible: getComputedStyle(el).visibility !== 'hidden' }));
  expect(canvas.width).toBeGreaterThan(640); expect(canvas.height).toBeGreaterThan(360); expect(canvas.visible).toBe(true);
  expect(firstShot.length,'actual rendered gameplay capture should not be blank').toBeGreaterThan(80_000);
  await page.mouse.move(620,390); await page.mouse.down(); await page.mouse.move(840,430,{steps:12}); await page.mouse.up(); await page.waitForTimeout(1200);
  const second = await page.evaluate(() => window.__GAME_TEST__.snapshot());
  await page.screenshot({ path: 'test-results/graphics-high-gameplay-angle.png', fullPage: false });
  const secondShot = await page.screenshot({ path: 'test-results/graphics-high-gameplay-angle.png', fullPage: false });
  expect(secondShot.length,'second gameplay camera capture should contain rendered scene').toBeGreaterThan(80_000);
  expect(pageErrors,'no uncaught errors during rendered high quality gameplay').toEqual([]);
  expect(failedRequests,'no failed runtime asset requests').toEqual([]);
  await test.info().attach('graphics-render-snapshot.json',{body:Buffer.from(JSON.stringify({first,second},null,2)),contentType:'application/json'});
});
