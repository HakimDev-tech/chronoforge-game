import { expect, test } from '@playwright/test';

test('desktop workshop starts with a live 3D canvas and usable HUD', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  const canvas = page.locator('#canvas-container canvas');
  await expect(canvas).toHaveCount(1);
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

test('compass diagnostic requires real 3D inspection, evidence-based diagnosis and mechanical repair', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  const panel = page.locator('#diagnostic-panel');
  const canvas = page.locator('#canvas-container canvas');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.diagnostic-stage-heading small').first()).toContainText(/EXAMEN DU MÉCANISME|MECHANISM INSPECTION|فحص/i);

  const canvasPoint = (bounds: NonNullable<Awaited<ReturnType<typeof canvas.boundingBox>>>, xRatio: number, yRatio: number) => ({
    x: bounds.x + bounds.width * xRatio,
    y: bounds.y + bounds.height * yRatio,
  });

  const inspectEvidence = async (evidenceId: string, xRatio: number, yRatio: number) => {
    const evidenceButton = panel.locator(`[data-evidence="${evidenceId}"]`);
    await expect(evidenceButton).toBeEnabled();
    await evidenceButton.click();
    await expect(panel.locator('.diagnostic-footer [aria-live="polite"]')).toContainText(/pièce|part|الجزء/i);

    const bounds = await canvas.boundingBox();
    expect(bounds).not.toBeNull();
    const point = canvasPoint(bounds!, xRatio, yRatio);
    const hitTarget = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point);
    expect(hitTarget).toBe('canvas');
    await page.mouse.click(point.x, point.y);
    await expect(panel.locator('.diagnostic-evidence.is-observed')).toHaveCount(
      evidenceId === 'needle-resistance' ? 1 : 2,
      { timeout: 8_000 },
    );
  };

  // Target points follow the responsive camera framing: the compass sits lower
  // in the mobile viewport, so a fixed vertical ratio misses the needle there.
  // The horizontal ratio stays centered on the needle's projected axis.
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  const needleY = bounds!.width < 600 ? 0.45 : 0.42;
  await inspectEvidence('needle-resistance', 0.5, needleY);
  await inspectEvidence('bearing-deposit', bounds!.width < 600 ? 0.44 : 0.44, 0.48);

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
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  const point = canvasPoint(bounds!, 0.44, 0.48);
  const hitTarget = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point);
  expect(hitTarget).toBe('canvas');
  await page.mouse.click(point.x, point.y);

  await expect(panel.locator('.diagnostic-stage-heading').first().locator('p')).toContainText('1 / 2', { timeout: 8_000 });
  await expect(panel.locator('[data-repair-action="lubricate-bearing"]')).toBeDisabled();
  await expect(panel.locator('[data-repair-action="clean-bearing"]')).toBeEnabled();

  // Brush cleaning requires repeated real pointer samples on the bearing.
  await panel.locator('[data-repair-action="clean-bearing"]').click();
  const bearingPoint = canvasPoint(bounds!, 0.44, 0.48);
  const centerX = bearingPoint.x;
  const centerY = bearingPoint.y;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  for (let sample = 1; sample <= 8; sample += 1) {
    await page.mouse.move(centerX + sample * 0.1, centerY + sample * 0.1, { steps: 1 });
  }
  await page.mouse.up();

  await expect(panel.locator('.diagnostic-test-bench')).toBeVisible({ timeout: 8_000 });
  await expect(panel.locator('.diagnostic-stage-heading p').last()).toContainText('2 / 2');
  expect(pageErrors).toEqual([]);

  // The diagnostic test bench is also gated by the completed repair state.
  await panel.locator('[data-bench-step="pivot-freedom"]').click();
  await panel.locator('[data-bench-step="bearing-cleanliness"]').click();
  await expect(panel.locator('[data-action="continue-restoration"]')).toBeVisible();
  await panel.locator('[data-action="continue-restoration"]').click();
  await expect(panel).toBeHidden();
  await expect(page.locator('#hint-text')).toContainText(/restauration|restoring|ترميم/i);
});
