import { expect, test } from '@playwright/test';

test('les dispositions se prévisualisent à la sélection et ne sont appliquées que sur confirmation', async ({ page }) => {
  await page.goto('/admin/settings/storefront');
  const choice = page.getByLabel('Disposition de départ');
  const primary = page.getByLabel('Couleur principale', { exact: true });
  const original = await primary.inputValue();
  const preview = page.frameLocator('iframe[title="Aperçu ordinateur"]').locator('.storefront').first();
  await choice.selectOption('nouveautes');
  await expect(preview).toHaveCSS('--ink', '#151515');
  await expect(primary).toHaveValue(original);
  await expect(page.getByRole('button', { name: 'Enregistrer la configuration' })).toHaveCount(0);
  await choice.selectOption('collections');
  await expect(preview).toHaveCSS('--ink', '#101a32');
  await expect(primary).toHaveValue(original);
  await page.reload();
  await expect(primary).toHaveValue(original);
  await expect(preview).toHaveCSS('--ink', original);
  await choice.selectOption('collections');
  await page.getByRole('button', { name: 'Appliquer la disposition' }).click();
  await expect(primary).toHaveValue('#101a32');
  await expect(page.locator('.config-section').nth(1).getByRole('checkbox', { name: 'Collections', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await page.reload();
  await expect(primary).toHaveValue('#101a32');
  await expect(preview).toHaveCSS('--ink', '#101a32');
});

test('enregistrer une autre modification ne conserve pas une disposition seulement prévisualisée', async ({ page }) => {
  await page.goto('/admin/settings/storefront');
  const primary = page.getByLabel('Couleur principale', { exact: true });
  const original = await primary.inputValue();
  await page.getByLabel('Nom de la boutique', { exact: true }).fill('Boutique personnalisée');
  await page.getByLabel('Disposition de départ').selectOption('nouveautes');
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await page.reload();
  await expect(page.getByLabel('Nom de la boutique', { exact: true })).toHaveValue('Boutique personnalisée');
  await expect(primary).toHaveValue(original);
});
