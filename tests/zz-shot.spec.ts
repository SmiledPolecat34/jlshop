import { test } from '@playwright/test';

test('capture réduction', async ({ page }) => {
  const out = process.env.OUT!;
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/admin/produits');
  await page.waitForTimeout(3000);
  await page.getByLabel('Montant de la réduction').fill('66');
  await page.getByLabel('Affichée en').selectOption('percent');
  await page.getByLabel('Montant de la réduction').fill('66');
  await page.locator('form.panel').screenshot({ path: `${out}/discount.png` });
  await page.getByRole('button', { name: 'Enregistrer le produit' }).click();
  await page.goto('/produit/psg-domicile');
  await page.locator('.product-price-panel').screenshot({ path: `${out}/discount-fp.png` });
});
