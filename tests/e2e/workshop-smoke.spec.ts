import { expect, test } from '@playwright/test';

test('desktop workshop starts with a live 3D canvas and usable HUD', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  const canvas = page.locator('#canvas-container canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute('data-compass-hero-asset', 'ready', { timeout: 15000 });
  await expect(canvas).toHaveAttribute('data-compass-hero-mounted', 'true', { timeout: 15000 });
  await page.screenshot({ path: `test-results/compass-authored-${test.info().project.name}.png`, fullPage: false });
  await expect(page.locator('#runtime-error')).toBeHidden();
  await expect(page.locator('#credits-value')).toBeVisible();
  await expect(page.locator('.tool-btn')).toHaveCount(5);
  await expect(page.locator('#mute-btn')).toHaveAttribute('aria-pressed', 'false');

  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.width).toBeGreaterThan(0);
  expect(bounds!.height).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test('language switch updates French, English and Arabic RTL', async ({ page }) => {
  await page.goto('/');
  const languageButton = page.locator('#lang-btn');

  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  await languageButton.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(languageButton).toHaveText('EN');

  await languageButton.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(languageButton).toHaveText('AR');
  await expect(page.locator('.tool-name').first()).not.toHaveText('Tournevis');
});

test('mobile viewport keeps the workshop canvas and HUD within the screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const canvas = page.locator('#canvas-container canvas');
  await expect(canvas).toHaveCount(1);
  await expect(page.locator('#runtime-error')).toBeHidden();
  await expect(page.locator('.tool-dock')).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    canvas: document.querySelector('#canvas-container canvas')?.getBoundingClientRect().width ?? 0,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.canvas).toBeGreaterThan(0);
});

test('WebGL initialization failure exposes recovery UI without disabling the HUD', async ({ page }) => {
  await page.addInitScript(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (['webgl', 'webgl2', 'experimental-webgl'].includes(type)) return null;
      return originalGetContext.call(this, type as never, ...(args as never[]));
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.goto('/');
  await expect(page.locator('#runtime-error')).toBeVisible();
  await expect(page.locator('#runtime-retry')).toBeVisible();

  await page.locator('#lang-btn').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#credits-value')).toBeVisible();
});

test('pocket watch binds its real gear train, mainspring, central pivot and balance regulator by stable IDs', async ({ page }) => {
  await seedCompletedOrders(page, 1); // Order 2 is the pocket watch.
  await page.goto('/');
  const canvas = page.locator('#canvas-container canvas');
  await expect(canvas).toHaveAttribute(
    'data-instrument-component-ids',
    'balance-pivot,balance-wheel,case,gear-01,gear-02,gear-03,hand-pivot,mainspring,pivot-01,pivot-02,pivot-03,plate,regulator-fork,root,watch-hands',
  );
  await expect(canvas).not.toHaveAttribute('data-compass-hero-asset');
  await expect(page.locator('#runtime-error')).toBeHidden();
});

test('compass diagnostic requires real 3D inspection, evidence-based diagnosis and mechanical repair', async ({ page }) => {
  // Full desktop restoration and test-bench flow now exceeds the 30s suite default in CI.
  // Preserve every interaction/assertion while giving this scenario a realistic execution budget.
  test.setTimeout(120_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  const canvas = page.locator('#canvas-container canvas');
  await expect(canvas).toHaveAttribute('data-instrument-component-ids', 'case,gear-01,gear-02,needle,needle-pivot,pivot-01,pivot-02,plate,root');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.diagnostic-stage-heading small').first()).toContainText(/EXAMEN DU MÉCANISME|MECHANISM INSPECTION|فحص/i);

  const projectedTargetPoint = async () => {
    await expect(canvas).toHaveAttribute('data-diagnostic-target-x', /.+/);
    await expect(canvas).toHaveAttribute('data-diagnostic-target-y', /.+/);
    return canvas.evaluate((element) => ({
      x: Number((element as HTMLCanvasElement).dataset.diagnosticTargetX),
      y: Number((element as HTMLCanvasElement).dataset.diagnosticTargetY),
    }));
  };

  const inspectEvidence = async (evidenceId: string) => {
    const evidenceButton = panel.locator(`[data-evidence="${evidenceId}"]`);
    await expect(evidenceButton).toBeEnabled();
    await evidenceButton.click();
    await expect(panel.locator('.diagnostic-footer [aria-live="polite"]')).toContainText(/pièce|part|الجزء/i);

    const point = await projectedTargetPoint();
    expect(Number.isFinite(point.x)).toBeTruthy();
    expect(Number.isFinite(point.y)).toBeTruthy();
    const hitTarget = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point);
    expect(hitTarget).toBe('canvas');
    await page.mouse.click(point.x, point.y);
    if (evidenceId === 'needle-resistance') {
      await expect(panel.locator('.diagnostic-evidence.is-observed')).toHaveCount(1, {
        timeout: 8_000,
      });
    } else {
      // Recording the final required evidence advances the workflow immediately
      // and replaces the inspection list with the diagnosis hypothesis stage.
      await expect(panel.locator('[data-hypothesis="bearing-friction"]')).toBeVisible({
        timeout: 8_000,
      });
    }
    return point;
  };

  // Coordinates come from projecting the actual 3D target through the active
  // camera. The click still goes through the canvas and the production raycaster.
  await inspectEvidence('needle-resistance');
  const bearingPoint = await inspectEvidence('bearing-deposit');

  await panel.locator('[data-hypothesis="axis-misalignment"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await expect(panel.locator('.diagnostic-footer [aria-live="polite"]')).toContainText(/Cette hypothèse|This hypothesis|هذا الافتراض/i);

  await panel.locator('[data-hypothesis="bearing-friction"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await expect(panel.locator('[data-intervention="clean-bearing"]')).toBeVisible();

  await panel.locator('[data-intervention="clean-bearing"]').click();
  await panel.locator('[data-intervention="lubricate-bearing"]').click();
  await panel.locator('[data-action="submit-plan"]').click();
  await expect(panel.locator('[data-repair-action="lubricate-bearing"]')).toBeVisible();

  // Arming a repair is not completion: the operation must hit the real 3D part.
  await panel.locator('[data-repair-action="lubricate-bearing"]').click();
  await expect(panel.locator('.diagnostic-footer [aria-live="polite"]')).toContainText(/Effectuez|Perform|نفّذ/i);
  // Use the target projected for the armed repair, not the earlier inspection point.
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-x', /.+/);
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-y', /.+/);
  const cleanRepairPoint = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetY),
  }));
  expect(Number.isFinite(cleanRepairPoint.x)).toBeTruthy();
  expect(Number.isFinite(cleanRepairPoint.y)).toBeTruthy();
  const hitTarget = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), cleanRepairPoint);
  expect(hitTarget).toBe('canvas');
  await page.mouse.click(cleanRepairPoint.x, cleanRepairPoint.y);
  await expect(panel.locator('.diagnostic-stage-heading').first().locator('p')).toContainText('1 / 2', { timeout: 8_000 });

  // A real reload must replay the accepted intervention from the deterministic baseline.
  await page.reload();
  await expect(panel).toBeVisible();
  await expect(panel.locator('.diagnostic-stage-heading').first().locator('p')).toContainText('1 / 2', { timeout: 12_000 });
  await expect(panel.locator('[data-repair-action="lubricate-bearing"]')).toBeDisabled();
  await expect(panel.locator('[data-repair-action="clean-bearing"]')).toBeEnabled();

  // The bench is available after a partial repair: it must expose the remaining
  // contamination fault rather than waiting for every planned action to finish.
  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible();
  await panel.locator('[data-bench-step="bearing-cleanliness"]').click();
  await expect(panel.locator('.diagnostic-test-bench')).toContainText('34');
  await expect(panel.locator('.diagnostic-test-bench')).toContainText(/Mesure hors tolérance|out of tolerance/i);
  await expect(panel.locator('[data-action="continue-restoration"]')).toHaveCount(0);
  await page.reload();
  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 12_000 });
  await expect(panel.locator('[data-bench-step="bearing-cleanliness"]')).toHaveCount(0);
  await expect(panel.locator('[data-bench-step="pivot-freedom"]')).toBeVisible();

  // Brush cleaning requires repeated real pointer samples on the bearing.
  await panel.locator('[data-repair-action="clean-bearing"]').click();
  // Arming a repair recentres the camera; use the freshly projected live
  // target rather than the stale inspection coordinate.
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-x', /.+/);
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-y', /.+/);
  const repairPoint = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetY),
  }));
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), repairPoint)).toBe('canvas');
  const centerX = repairPoint.x;
  const centerY = repairPoint.y;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  for (let sample = 1; sample <= 8; sample += 1) {
    // Keep the brush over the small 3D bearing while producing distinct
    // pointermove events; a steadily drifting diagonal leaves the mesh.
    const offset = sample % 2 === 0 ? 1 : -1;
    await page.mouse.move(centerX + offset, centerY + (sample % 4 < 2 ? 0 : 1), { steps: 1 });
  }
  await page.mouse.up();

  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 8_000 });
  // The first stage counter tracks completed repairs; the last belongs to
  // the separate test bench and must still be 0 / 2 before measurements.
  await expect(panel.locator('.diagnostic-stage-heading p').first()).toContainText('2 / 2');
  expect(pageErrors).toEqual([]);

  // The diagnostic test bench is also gated by the completed repair state.
  await panel.locator('[data-bench-step="pivot-freedom"]').click();
  await expect(panel.locator('[data-bench-step="pivot-freedom"]')).toHaveCount(0);
  // Bench readings are part of the commission save, not transient panel state.
  await page.reload();
  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 12_000 });
  await expect(panel.locator('[data-bench-step="pivot-freedom"]')).toHaveCount(0);
  await expect(panel.locator('[data-bench-step="bearing-cleanliness"]')).toBeVisible();
  await panel.locator('[data-bench-step="bearing-cleanliness"]').click();
  await expect(panel.locator('[data-action="continue-restoration"]')).toBeVisible();
  await panel.locator('[data-action="continue-restoration"]').click();
  await expect(panel).toBeHidden();
  await expect(page.locator('#hint-text')).toContainText(/restauration|restoring|ترميم/i);

  // The hand-off begins the workshop restoration phase; final certification is
  // intentionally unavailable until the real screws, cleaning, gear and oil
  // work makes the live scene readyToTest. The compass has no regulator calibration.
  const certification = page.locator('#certification-panel');
  await expect(certification).toBeHidden();
  const fixtureSave = await page.evaluate(() => {
    const raw = localStorage.getItem('chronoforge_save_v3');
    if (!raw) throw new Error('Commission save missing before workshop restore fixture.');
    const save = JSON.parse(raw);
    if (!save.commission?.workshopProgress) {
      throw new Error('Workshop progress snapshot missing from active commission.');
    }
    Object.assign(save.commission.workshopProgress, {
      removedScrewIndices: [0],
      rustCleanPercent: 42,
      hasBrokenGearRemoved: true,
      gearReplaced: true,
      cleanedPivotIndices: [0],
      oiledPivotIndices: [0],
      calibrated: true,
      calibrationStep: 0,
    });
    return JSON.stringify(save);
  });

  // Use a fresh browser context so the old page's beforeunload autosave cannot
  // overwrite the deliberately seeded fixture before the new app reads it.
  const browser = page.context().browser();
  if (!browser) throw new Error('Chromium browser handle is unavailable.');
  const viewport = page.viewportSize();
  const isMobile = (viewport?.width ?? 0) < 600;
  const restoredContext = await browser.newContext({
    viewport: viewport ?? undefined,
    isMobile,
    hasTouch: isMobile,
    storageState: {
      cookies: [],
      origins: [{
        origin: new URL(page.url()).origin,
        localStorage: [{ name: 'chronoforge_save_v3', value: fixtureSave }],
      }],
    },
  });
  try {
    const restoredPage = await restoredContext.newPage();
    await restoredPage.goto(new URL('/', page.url()).toString());
    await expect(restoredPage.locator('#diagnostic-panel')).toBeHidden({ timeout: 12_000 });
    await expect(restoredPage.locator('#certification-panel')).toBeHidden();
    const restored = await restoredPage.evaluate(() => {
      const raw = localStorage.getItem('chronoforge_save_v3');
      const save = raw ? JSON.parse(raw) : null;
      return {
        phase: save?.commission?.commissionPhase,
        workshop: save?.commission?.workshopProgress,
      };
    });
    expect(restored.phase).toBe('certification');
    expect(restored.workshop).toMatchObject({
      schemaVersion: 1,
      orderNumber: 1,
      removedScrewIndices: [0],
      rustCleanPercent: 42,
      hasBrokenGearRemoved: true,
      gearReplaced: true,
      cleanedPivotIndices: [0],
      oiledPivotIndices: [0],
      calibrated: true,
      calibrationStep: 0,
    });
    await expect(restoredPage.locator('#screws-count')).toHaveText('1/4');
    await expect(restoredPage.locator('#rust-count')).toHaveText('42%');
    await expect(restoredPage.locator('#gear-count')).toHaveText('1/1');
    await expect(restoredPage.locator('#oil-count')).toHaveText('1/3');
    await expect(restoredPage.locator('#calibrate-count')).toHaveText('1/1');
    await expect(restoredPage.locator('#hint-text')).toContainText(/vis|screws|rouille|rust|engrenage|gear|ترميم|براغي/i);

    // A complete, blueprint-valid workshop snapshot isolates the certification
    // and payout boundary from pointer-driven repair coverage above.
    await restoredPage.evaluate(() => {
      const raw = localStorage.getItem('chronoforge_save_v3');
      if (!raw) throw new Error('Commission save missing before certification fixture.');
      const save = JSON.parse(raw);
      Object.assign(save.commission.workshopProgress, {
        removedScrewIndices: [0, 1, 2, 3],
        rustCleanPercent: 100,
        hasBrokenGearRemoved: true,
        gearReplaced: true,
        cleanedPivotIndices: [0, 1, 2],
        oiledPivotIndices: [0, 1, 2],
        calibrated: true,
        calibrationStep: 0,
        isCertified: false,
        restorationCertificationPassed: false,
      });
      localStorage.setItem('chronoforge_save_v3', JSON.stringify(save));
    });
    await restoredPage.reload();
    const finalBench = restoredPage.locator('#certification-panel');
    await expect(finalBench).toBeVisible({ timeout: 12_000 });
    await expect(finalBench.locator('[data-certification-step]')).toHaveCount(2);

    for (const stepId of ['compass-pivot', 'compass-stability']) {
      await finalBench.locator(`[data-certification-step="${stepId}"]`).click();
      await expect(finalBench.locator(`[data-certification-step="${stepId}"]`)).toHaveCount(0, { timeout: 10_000 });
      await expect(finalBench).toContainText(/Conforme|Pass/);
    }
    await expect(finalBench.locator('.diagnostic-stage-heading')).toContainText(/Tous les critères sont conformes|All acceptance criteria passed/);
    await restoredPage.locator('[data-tool="wind"]').click();
    await expect(restoredPage.locator('#certified-overlay')).toBeVisible({ timeout: 8_000 });
    await expect(restoredPage.locator('#reward-text')).toContainText(/\\+\\d+ CF/);
    await expect(restoredPage.locator('#orders-value')).toHaveText('1');
    await expect(restoredPage.locator('#credits-value')).not.toHaveText('0 CF');

    // The payout is durable and must not be replayed when the completed order reloads.
    const paidCredits = await restoredPage.locator('#credits-value').textContent();
    await restoredPage.reload();
    await expect(restoredPage.locator('#orders-value')).toHaveText('1');
    await expect(restoredPage.locator('#credits-value')).toHaveText(paidCredits ?? '');
    await expect(restoredPage.locator('#diagnostic-panel')).toBeVisible();
  } finally {
    await restoredContext.close();
  }
});


async function seedCompletedOrders(page: import('@playwright/test').Page, ordersCompleted: number) {
  await page.addInitScript((completed) => {
    localStorage.setItem('chronoforge_save_v2', JSON.stringify({
      version: 2,
      credits: 0,
      ordersCompleted: completed,
      muted: true,
      lang: 'fr',
      upgrades: {},
      automation: { machines: {}, cleanedParts: 0, lubricatedPivots: 0, lastUpdatedAt: 0, passiveCreditRemainder: 0 },
    }));
  }, ordersCompleted);
}

async function inspect3DTarget(page: import('@playwright/test').Page, panel: import('@playwright/test').Locator, evidenceId: string, finalEvidence: boolean) {
  const canvas = page.locator('#canvas-container canvas');
  const evidenceButton = panel.locator(`[data-evidence="${evidenceId}"]`);
  await expect(evidenceButton).toBeEnabled();
  await evidenceButton.click();
  await expect(canvas).toHaveAttribute('data-diagnostic-target-x', /.+/);
  await expect(canvas).toHaveAttribute('data-diagnostic-target-y', /.+/);
  const point = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticTargetY),
  }));
  expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBeTruthy();
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point)).toBe('canvas');
  await page.mouse.click(point.x, point.y);
  if (finalEvidence) {
    await expect(panel.locator('[data-hypothesis]').first()).toBeVisible({ timeout: 8_000 });
  } else {
    await expect(panel.locator('.diagnostic-evidence.is-observed')).toHaveCount(1, { timeout: 8_000 });
  }
  return point;
}

test('pocket watch diagnostic uses real 3D evidence and unlocks the correct transmission repair plan', async ({ page }) => {
  await seedCompletedOrders(page, 6); // Order 7 selects the first pocket-watch diagnostic case.
  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  await expect(page.locator('#canvas-container canvas')).toHaveAttribute(
    'data-instrument-component-ids',
    'balance-pivot,balance-wheel,case,gear-01,gear-02,gear-03,hand-pivot,mainspring,pivot-01,pivot-02,pivot-03,plate,regulator-fork,root,watch-hands',
  );
  await expect(panel).toBeVisible();
  await expect(panel).toContainText(/Montre de poche|Pocket Watch|ساعة جيب/i);

  await inspect3DTarget(page, panel, 'tooth-wear', false);
  await inspect3DTarget(page, panel, 'train-interruption', true);
  await panel.locator('[data-hypothesis="worn-transmission"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await expect(panel.locator('[data-intervention="replace-worn-gear"]')).toBeVisible();
  await panel.locator('[data-intervention="replace-worn-gear"]').click();
  await panel.locator('[data-intervention="verify-mesh"]').click();
  await panel.locator('[data-action="submit-plan"]').click();
  await expect(panel.locator('[data-repair-action="replace-worn-gear"]')).toBeVisible();
  await expect(panel.locator('[data-repair-action="verify-mesh"]')).toBeVisible();
});

test('astrolabe ring fault supports real 3D inspection, repair actions and its instrument test bench', async ({ page }) => {
  // This full 3D restoration path consistently runs just over Playwright's 30s default in CI.
  // Keep the assertion path intact while allowing realistic headless-WebGL execution time.
  test.setTimeout(45_000);
  await seedCompletedOrders(page, 3); // Order 4 is the astrolabe ring-friction case.
  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  const canvas = page.locator('#canvas-container canvas');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText(/Astrolabe|astrolabe|أسطرلاب/i);
  await expect(canvas).toHaveAttribute('data-instrument-component-ids', 'case,gear-01,gear-02,gear-03,gear-04,gear-05,pivot-01,pivot-02,pivot-03,pivot-04,pivot-05,plate,ring-01,ring-02,ring-03,ring-pivot-01,ring-pivot-02,ring-pivot-03,root');
  await expect(canvas).not.toHaveAttribute('data-compass-hero-asset');

  const ringPoint = await inspect3DTarget(page, panel, 'ring-binding', false);
  await inspect3DTarget(page, panel, 'track-residue', true);
  await panel.locator('[data-hypothesis="ring-friction"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await panel.locator('[data-intervention="clean-ring-track"]').click();
  await panel.locator('[data-intervention="lubricate-ring-bearing"]').click();
  await panel.locator('[data-action="submit-plan"]').click();

  await panel.locator('[data-repair-action="clean-ring-track"]').click();
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-x', /.+/);
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-y', /.+/);
  const repairRingPoint = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetY),
  }));
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), repairRingPoint)).toBe('canvas');
  await page.mouse.move(repairRingPoint.x, repairRingPoint.y);
  await page.mouse.down();
  for (let sample = 1; sample <= 8; sample += 1) {
    // Sample a tight area on the visible ring surface instead of drifting
    // off the narrow torus with a long diagonal stroke.
    const offset = sample % 2 === 0 ? 1 : -1;
    await page.mouse.move(repairRingPoint.x + offset, repairRingPoint.y + (sample % 4 < 2 ? 0 : 1), { steps: 1 });
  }
  await page.mouse.up();

  await expect(panel.locator('[data-repair-action="lubricate-ring-bearing"]')).toBeEnabled({ timeout: 8_000 });
  await panel.locator('[data-repair-action="lubricate-ring-bearing"]').click();
  await page.mouse.click(repairRingPoint.x, repairRingPoint.y);
  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 8_000 });
  await panel.locator('[data-bench-step="ring-freedom"]').click();
  await panel.locator('[data-bench-step="track-cleanliness"]').click();
  await expect(panel.locator('[data-action="continue-restoration"]')).toBeVisible();
  await panel.locator('[data-action="continue-restoration"]').click();
  await expect(panel).toBeHidden();
  await expect(page.locator('#hint-text')).toContainText(/restauration|restoring|ترميم/i);
});

test('compass axis alignment repair resolves the live needle and pivots through stable component IDs', async ({ page }) => {
  await seedCompletedOrders(page, 5); // Order 6 selects the second compass diagnostic case.
  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  const canvas = page.locator('#canvas-container canvas');

  await expect(canvas).toHaveAttribute('data-instrument-component-ids', 'case,gear-01,gear-02,needle,needle-pivot,pivot-01,pivot-02,plate,root');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText(/Boussole|Compass|بوصلة/i);

  const needlePoint = await inspect3DTarget(page, panel, 'needle-wobble', false);
  await inspect3DTarget(page, panel, 'pivot-offset', true);

  await panel.locator('[data-hypothesis="axis-misalignment"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await expect(panel.locator('[data-intervention="realign-axis"]')).toBeVisible();

  await panel.locator('[data-intervention="realign-axis"]').click();
  await panel.locator('[data-action="submit-plan"]').click();
  await expect(panel.locator('[data-repair-action="realign-axis"]')).toBeVisible();

  await panel.locator('[data-repair-action="realign-axis"]').click();
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), needlePoint)).toBe('canvas');
  await page.mouse.click(needlePoint.x, needlePoint.y);

  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 8_000 });
  await expect(panel.locator('[data-repair-action="realign-axis"]')).toBeDisabled();
});

test('active compass commission resumes its diagnostic phase and inspected components after reload', async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  await expect(panel).toBeVisible();

  await inspect3DTarget(page, panel, 'needle-resistance', false);
  await inspect3DTarget(page, panel, 'bearing-deposit', true);
  await panel.locator('[data-hypothesis="bearing-friction"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await expect(panel.locator('[data-intervention="clean-bearing"]')).toBeVisible();

  const beforeReload = await page.evaluate(() => {
    const raw = localStorage.getItem('chronoforge_save_v3');
    return raw ? JSON.parse(raw).commission : null;
  });
  expect(beforeReload?.orderNumber).toBe(1);
  expect(beforeReload?.diagnosticSession?.phase).toBe('intervention');
  expect(beforeReload?.diagnosticSession?.observedEvidenceIds).toHaveLength(2);
  expect(beforeReload?.componentState?.components?.['needle-pivot']?.inspectionCount).toBe(2);

  await page.reload();
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-intervention="clean-bearing"]')).toBeVisible();
  const afterReload = await page.evaluate(() => {
    const raw = localStorage.getItem('chronoforge_save_v3');
    return raw ? JSON.parse(raw).commission : null;
  });
  expect(afterReload?.diagnosticSession?.phase).toBe('intervention');
  expect(afterReload?.diagnosticSession?.observedEvidenceIds).toHaveLength(2);
  expect(afterReload?.componentState?.components?.['needle-pivot']?.inspectionCount).toBe(2);
});


test('compass restoration completes through real 3D workshop interactions without progress fixtures', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  const canvas = page.locator('#canvas-container canvas');
  await expect(panel).toBeVisible();

  // Complete the real diagnostic, repair and mechanical test-bench handoff.
  await inspect3DTarget(page, panel, 'needle-resistance', false);
  await inspect3DTarget(page, panel, 'bearing-deposit', true);
  await panel.locator('[data-hypothesis="bearing-friction"]').click();
  await panel.locator('[data-action="submit-diagnosis"]').click();
  await panel.locator('[data-intervention="clean-bearing"]').click();
  await panel.locator('[data-intervention="lubricate-bearing"]').click();
  await panel.locator('[data-action="submit-plan"]').click();

  await panel.locator('[data-repair-action="lubricate-bearing"]').click();
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-x', /.+/);
  await expect(canvas).toHaveAttribute('data-diagnostic-repair-target-y', /.+/);
  let repairPoint = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetY),
  }));
  await page.mouse.click(repairPoint.x, repairPoint.y);
  await expect(panel.locator('[data-repair-action="clean-bearing"]')).toBeEnabled();

  await panel.locator('[data-repair-action="clean-bearing"]').click();
  repairPoint = await canvas.evaluate((element) => ({
    x: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetX),
    y: Number((element as HTMLCanvasElement).dataset.diagnosticRepairTargetY),
  }));
  await page.mouse.move(repairPoint.x, repairPoint.y);
  await page.mouse.down();
  for (let sample = 1; sample <= 10; sample += 1) {
    const offset = sample % 2 === 0 ? 1 : -1;
    await page.mouse.move(repairPoint.x + offset, repairPoint.y + (sample % 3), { steps: 1 });
  }
  await page.mouse.up();
  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 12_000 });
  await panel.locator('[data-bench-step="bearing-cleanliness"]').click();
  await panel.locator('[data-bench-step="pivot-freedom"]').click();
  await expect(panel.locator('[data-action="continue-restoration"]')).toBeVisible();
  await panel.locator('[data-action="continue-restoration"]').click();
  await expect(panel).toBeHidden();

  const readWorkshopTarget = async () => {
    await expect(canvas).toHaveAttribute('data-workshop-target-x', /.+/, { timeout: 8_000 });
    await expect(canvas).toHaveAttribute('data-workshop-target-y', /.+/);
    return canvas.evaluate((element) => ({
      x: Number((element as HTMLCanvasElement).dataset.workshopTargetX),
      y: Number((element as HTMLCanvasElement).dataset.workshopTargetY),
    }));
  };
  const clickNextWorkshopTarget = async () => {
    const point = await readWorkshopTarget();
    expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBeTruthy();
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point)).toBe('canvas');
    await page.mouse.click(point.x, point.y);
  };

  // Remove all four real screws using the production raycaster.
  await page.locator('[data-tool="screwdriver"]').click();
  for (let index = 1; index <= 4; index += 1) {
    await clickNextWorkshopTarget();
    await expect(page.locator('#screws-count')).toHaveText(`${index}/4`, { timeout: 8_000 });
  }

  // Brush the actual circular rust mesh. The grid is projected from its local
  // surface, so every pointer sample still passes through the canvas raycaster.
  await page.locator('[data-tool="brush"]').click();
  await expect(canvas).toHaveAttribute('data-workshop-rust-points', /.+/);
  const rustPoints = await canvas.evaluate((element) => JSON.parse((element as HTMLCanvasElement).dataset.workshopRustPoints ?? '[]') as Array<{x:number;y:number}>);
  expect(rustPoints.length).toBeGreaterThan(20);
  await page.mouse.move(rustPoints[0].x, rustPoints[0].y);
  await page.mouse.down();
  for (const point of rustPoints.slice(1)) await page.mouse.move(point.x, point.y, { steps: 1 });
  await page.mouse.up();
  await expect(page.locator('#rust-count')).toHaveText('100%', { timeout: 15_000 });

  // Remove the worn gear and install the spare gear with real tweezers clicks.
  await page.locator('[data-tool="tweezers"]').click();
  await clickNextWorkshopTarget();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('chronoforge_save_v3');
    const save = raw ? JSON.parse(raw) : null;
    return save?.commission?.workshopProgress?.hasBrokenGearRemoved === true;
  }, undefined, { timeout: 12_000 });
  await expect(page.locator('#gear-count')).toHaveText('0/1');
  await clickNextWorkshopTarget();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('chronoforge_save_v3');
    const save = raw ? JSON.parse(raw) : null;
    return save?.commission?.workshopProgress?.gearReplaced === true;
  }, undefined, { timeout: 12_000 });
  await expect(page.locator('#gear-count')).toHaveText('1/1', { timeout: 12_000 });

  // Oil each real pivot; each successful click advances the live target.
  await page.locator('[data-tool="oil"]').click();
  for (let index = 1; index <= 3; index += 1) {
    await clickNextWorkshopTarget();
    await expect(page.locator('#oil-count')).toHaveText(`${index}/3`, { timeout: 8_000 });
  }

  const certification = page.locator('#certification-panel');
  await expect(certification).toBeVisible({ timeout: 12_000 });
  for (const stepId of ['compass-pivot', 'compass-stability']) {
    await certification.locator(`[data-certification-step="${stepId}"]`).click();
    await expect(certification.locator(`[data-certification-step="${stepId}"]`)).toHaveCount(0, { timeout: 10_000 });
  }
  await expect(certification).toContainText(/Tous les critères sont conformes|All acceptance criteria passed/);
  await page.locator('[data-tool="wind"]').click();
  await expect(page.locator('#certified-overlay')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#orders-value')).toHaveText('1');
  await expect(page.locator('#reward-text')).toContainText(/\\+\\d+ CF/);

  const credits = await page.locator('#credits-value').textContent();
  await page.reload();
  await expect(page.locator('#orders-value')).toHaveText('1');
  await expect(page.locator('#credits-value')).toHaveText(credits ?? '');
  await expect(page.locator('#diagnostic-panel')).toBeVisible();
  expect(errors).toEqual([]);
});
