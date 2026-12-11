import { expect, test } from '@playwright/test';

for (const width of [390, 768, 1024]) {
  test(`le menu d’administration reste utilisable à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/admin/commandes');
    const menu = page.locator('.admin-menu-toggle');
    const navigation = page.getByRole('navigation', { name: 'Administration' });
    await expect(menu).toBeVisible();
    await expect(navigation).toBeHidden();
    await menu.click();
    await expect(menu).toHaveAccessibleName('Fermer le menu administration');
    await expect(navigation).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
    await expect(menu).toBeFocused();
    await menu.click();
    await navigation.getByRole('link', { name: 'Produits', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Produits', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('les libellés accessibles personnalisés sont conservés et utilisés', async ({ page }) => {
  await page.goto('/admin/settings/storefront?onglet=fonctionnalites');
  const settings = page.locator('.cms-accessibility');
  await settings.locator('summary').click();
  await expect(settings.getByLabel('Bouton de recherche', { exact: true })).toHaveValue('Rechercher');
  await settings.getByLabel('Bouton de recherche', { exact: true }).fill('Ouvrir la recherche');
  await settings.getByLabel('Photo suivante', { exact: true }).fill('Image suivante');
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuration enregistrée' })).toBeVisible();
  await page.reload();
  await settings.locator('summary').click();
  await expect(settings.getByLabel('Bouton de recherche', { exact: true })).toHaveValue('Ouvrir la recherche');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Ouvrir la recherche', exact: true })).toBeVisible();
  await page.goto('/produit/colombie-domicile-26');
  await expect(page.getByRole('button', { name: 'Image suivante', exact: true })).toBeAttached();
});

test('la recherche de produits facilite leur sélection', async ({ page }) => {
  await page.goto('/admin/produits');
  await page.getByLabel('Rechercher un produit', { exact: true }).fill('Colombie Domicile 26');
  await page.getByRole('button', { name: /Maillot Colombie Domicile 26/ }).click();
  await expect(page.getByLabel('Nom du produit')).toHaveValue('Maillot Colombie Domicile 26');
});

test('les typographies ajoutées sont disponibles dans l’aperçu et après enregistrement', async ({ page }) => {
  await page.goto('/admin/settings/storefront?onglet=identite');
  const font = page.getByRole('combobox', { name: 'Typographie', exact: true });
  await font.selectOption('DM Sans Variable');
  const preview = page.frameLocator('iframe[title="Aperçu ordinateur"]');
  await expect(preview.locator('.storefront:not(.assistant-preview)')).toHaveCSS('--display', '"DM Sans Variable", sans-serif');
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuration enregistrée' })).toBeVisible();
  await page.reload();
  await expect(font).toHaveValue('DM Sans Variable');
  await page.goto('/');
  await expect(page.locator('.storefront')).toHaveCSS('--display', '"DM Sans Variable", sans-serif');
  expect(await page.evaluate(async () => {
    await document.fonts.load('700 16px "DM Sans Variable"');
    return document.fonts.check('700 16px "DM Sans Variable"');
  })).toBe(true);
});
