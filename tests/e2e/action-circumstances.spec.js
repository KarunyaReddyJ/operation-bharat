[stdout cut: the last 4000 of 20614 bytes]
 actor').toBeGreaterThan(0.3);
    const after = await snap(page); finite(after.player.position,'mobile action position'); expect(after.player.hp).toBeGreaterThan(0);
    expect(after.renderer.canvasWidth).toBeGreaterThan(0); await page.screenshot({path:'test-results/mobile-portrait-gameplay.png'});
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
  await page.locator('#btn-ads').dispatchEvent('pointerdown',{pointerId:22,pointerType:'touch',isPrimary:true,button:0,buttons:1}); await wait(page,250); const aimed = await snap(page); expect(aimed.player.aiming,'ADS control should toggle aiming state').toBe(true);
  await page.locator('#btn-ads').dispatchEvent('pointerup',{pointerId:22,pointerType:'touch',isPrimary:true,button:0,buttons:0}); await wait(page,250); const released = await snap(page); expect(released.player.aiming).toBe(false);
  expect(aimed.player.position.every(Number.isFinite)).toBe(true); expect(released.player.hp).toBeGreaterThan(0);
  await evidence(test.info(),'action-character-stances-aim',{stand,crouch,prone,sit,recovered,aimed,released,errors,consoleErrors}); expect(errors).toEqual([]);
});


test('jetpack: thrust raises actor, consumes fuel and recovers after release', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page); await landAt(page,-3000,3000);
  const grounded = await snap(page); expect(grounded.player.fuel).toBeGreaterThan(20);
  await keys(page,{Space:1}); await wait(page,1300); const thrust = await snap(page); await keys(page,{});
  expect(thrust.player.position[1],'jetpack thrust should lift player above starting height').toBeGreaterThan(grounded.player.position[1]+0.6);
  expect(thrust.player.fuel,'jetpack thrust should consume fuel').toBeLessThan(grounded.player.fuel);
  await wait(page,2200); const recovered = await snap(page); finite(recovered.player.position,'jetpack recovery'); expect(recovered.player.hp).toBeGreaterThan(0);
  await evidence(test.info(),'action-jetpack-thrust-recovery',{grounded,thrust,recovered,errors,consoleErrors}); expect(errors).toEqual([]);
});



test('loot interaction: nearby weapon pickup unlocks its slot and supplies ammunition', async ({ page }) => {
  test.setTimeout(180000); const { errors, consoleErrors } = await start(page,'hyderabad','battle-royale'); const before = await snap(page);
  const pickup = before.pickups.find(p => p.kind === 'weapon' && p.weapon !== 0 && !before.player.ownedWeapons[p.weapon]); expect(pickup,'map should provide a weapon loot pickup').toBeTruthy();
  await landAt(page,pickup.x,pickup.z); await page.keyboard.press('E'); await wait(page,450); const after = await snap(page);
  expect(after.player.ownedWeapons[pickup.weapon],'interaction should unlock weapon pickup').toBe(true);
  expect(after.player.ammo[pickup.weapon],'loot should supply magazine ammo').toBeGreaterThan(0);
  expect(after.player.weaponIndex,'looted weapon should become selected').toBe(pickup.weapon);
  await evidence(test.info(),'action-loot-pickup',{before,pickup,after,errors,consoleErrors}); expect(errors).toEqual([]);
});