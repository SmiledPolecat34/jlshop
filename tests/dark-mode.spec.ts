import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'light' });

test('le bouton lune / soleil bascule le thème et le mémorise', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Passer en mode clair' }).click();
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
});

test('l’administration reste claire et pilote le mode sombre', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
  await page.goto('/admin/settings/storefront');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
  await page
    .getByLabel('Afficher le bouton lune / soleil dans l’en-tête')
    .uncheck();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
  await expect(
    page.getByRole('button', { name: /Passer en mode (sombre|clair)/ }),
  ).toHaveCount(0);
});

test('le thème par défaut « sombre » s’applique sans choix du visiteur', async ({ page }) => {
  await page.goto('/admin/settings/storefront');
  await page.getByLabel('Thème à la première visite').selectOption('dark');
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
