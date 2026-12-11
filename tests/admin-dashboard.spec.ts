import { expect, test } from '@playwright/test';

test('le tableau de bord résume l’activité et mène aux commandes', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeVisible();
  const indicators = page.getByRole('list', { name: 'Indicateurs' }).getByRole('listitem');
  await expect(indicators).toHaveCount(4);
  await expect(indicators.filter({ has: page.getByText('Commandes', { exact: true }) })).toContainText('10');
  await expect(page.getByRole('region', { name: 'À traiter' })).toContainText('Commandes à transmettre');
  await page.getByRole('region', { name: 'Dernières commandes' }).getByRole('link', { name: /JL-1001/ }).click();
  await expect(page).toHaveURL(/\/admin\/commandes\?id=JL-1001/);
});

for (const width of [390, 768, 1440])
  test(`tableau de bord sans débordement à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Dernières commandes' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
  });
