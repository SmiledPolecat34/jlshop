import { expect, test } from '@playwright/test';

test('un preset garde les deux fonds, et le même nom le met à jour', async ({ page }) => {
  await page.goto('/admin/settings/storefront');
  const background = page.getByLabel('Fond de la page', { exact: true });
  const cards = page.getByLabel('Cartes, menus et fenêtres', { exact: true });
  const choice = page.getByLabel('Preset enregistré');
  await expect(background).toBeVisible({ timeout: 60_000 });

  async function savePreset(page_: string, surface: string) {
    await background.fill(page_);
    await cards.fill(surface);
    await page.getByLabel('Nom du preset').fill('Rose');
    await page.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  }

  // Les réglages enregistrés ne sont relus qu'après l'hydratation.
  await expect(async () => {
    await savePreset('#fdf3e1', '#fbeed5');
    await expect(choice).toBeVisible({ timeout: 1000 });
  }).toPass();
  await savePreset('#f7f0f0', '#f1e5e5');
  await expect(choice.getByRole('option', { name: 'Rose' })).toHaveCount(1);

  await background.fill('#ffffff');
  await cards.fill('#ffffff');
  await page.reload();
  await choice.selectOption({ label: 'Rose' });
  await page.getByRole('button', { name: 'Appliquer le preset' }).click();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await page.reload();
  await expect(background).toHaveValue('#f7f0f0');
  await expect(cards).toHaveValue('#f1e5e5');
});
