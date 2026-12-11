import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'light' });

test('l’aperçu de la boutique est cliquable et navigue sans quitter l’administration', async ({
  page,
}) => {
  await page.goto('/admin/settings/storefront');
  const preview = page.frameLocator('iframe[title="Aperçu ordinateur"]');
  const bar = page.locator('.preview-browser-bar');
  const back = page.getByRole('button', {
    name: 'Revenir à la page précédente de l’aperçu',
  });
  await expect(back).toBeDisabled();

  await preview.locator('a[href="/catalogue"]:visible').first().dispatchEvent('click');
  await expect(bar).toContainText('jlshop.fr/catalogue');
  await expect(page).toHaveURL(/\/admin\/settings\/storefront$/);

  // Un filtre du catalogue reste dans l'aperçu.
  await preview.locator('a[href*="league="]:visible').first().dispatchEvent('click');
  await expect(bar).toContainText('league=');
  await expect(page).toHaveURL(/\/admin\/settings\/storefront$/);

  // Une fiche produit s'ouvre, puis « retour » revient en arrière.
  await preview.locator('a[href^="/produit/"]:visible').first().dispatchEvent('click');
  await expect(bar).toContainText('jlshop.fr/produit/');
  await back.click();
  await expect(bar).toContainText('league=');
  await expect(page).toHaveURL(/\/admin\/settings\/storefront$/);
});

test('la correction automatique règle tous les contrastes, clair et sombre', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/admin/settings/storefront?onglet=presets');
  await expect(
    page.frameLocator('iframe[title^="Aperçu"]').locator('.storefront').first(),
  ).toBeAttached({ timeout: 30_000 });
  // Un accent jaune vif : illisible en texte comme en fond de bouton.
  await page.getByLabel('Couleur d’accent', { exact: true }).first().fill('#ffd400');
  await expect(page.locator('.contrast-summary').first()).toContainText('Non conforme');

  await page.getByRole('button', { name: 'Corriger automatiquement' }).first().click();
  const note = page
    .locator('.contrast-fix-note[role="status"]')
    .filter({ hasText: 'Tous les textes atteignent 4,5:1' })
    .first();
  await expect(note).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.contrast-summary').first()).toContainText('Conforme WCAG AA');
  const modes = page.getByRole('group', { name: 'Mode dont régler les couleurs' });
  await modes.getByRole('button', { name: 'Sombre' }).click();
  await expect(page.getByLabel('Contraste du mode sombre (RGAA)')).toContainText(
    'Mode sombre conforme RGAA 3.2',
  );
  await expect(page.locator('.preview-issue-count')).toContainText(
    'Aucun problème de contraste',
  );

  // « Revenir » rétablit l'accent d'origine.
  await modes.getByRole('button', { name: 'Clair' }).click();
  await page.getByRole('button', { name: 'Revenir à mes couleurs d’origine' }).first().click();
  await expect(page.getByLabel('Couleur d’accent', { exact: true }).first()).toHaveValue('#ffd400');
});
