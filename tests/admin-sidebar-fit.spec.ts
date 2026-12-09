import { expect, test } from '@playwright/test';

for (const height of [550, 600, 768, 900, 1080]) {
  test(`tous les liens du menu tiennent sans défilement à ${height} px de haut`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height });
    await page.goto('/admin/acces-cms');
    const sidebar = page.locator('.admin-sidebar');
    await expect(sidebar.getByRole('link', { name: 'Voir la boutique', exact: true })).toBeVisible();
    const dimensions = await sidebar.evaluate((element) => ({
      scroll: element.scrollHeight,
      client: element.clientHeight,
      overflow: getComputedStyle(element).overflowY,
      links: [...element.querySelectorAll('nav a')].map((link) => {
        const box = link.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, height: box.height };
      }),
    }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client + 1);
    expect(dimensions.overflow).toBe('visible');
    for (const link of dimensions.links) {
      expect(link.top).toBeGreaterThanOrEqual(0);
      expect(link.bottom).toBeLessThanOrEqual(height);
      expect(link.height).toBeGreaterThanOrEqual(30);
    }
    await sidebar.screenshot({ path: `test-results/sidebar-${height}.png` });
  });
}

test('un écran très bas utilise le menu compact', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 480 });
  await page.goto('/admin/acces-cms');
  const toggle = page.locator('.admin-menu-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  const link = page.locator('#admin-navigation').getByRole('link', { name: 'Voir la boutique', exact: true });
  await expect(link).toBeVisible();
  expect((await link.boundingBox())!.y + (await link.boundingBox())!.height).toBeLessThan(480);
});
