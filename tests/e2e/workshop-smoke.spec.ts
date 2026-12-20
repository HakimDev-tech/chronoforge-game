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
