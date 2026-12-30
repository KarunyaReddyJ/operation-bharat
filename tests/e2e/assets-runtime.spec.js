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
  await expect(page.locator('#menu')).toBeHidden({ timeout: 90_000 });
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
