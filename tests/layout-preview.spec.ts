import { expect, test, type Page } from '@playwright/test';
import { openTab } from './tabs';

const radio = (page: Page, name: string) => page.getByRole('radio', { name });
const primary = (page: Page) => page.getByLabel('Couleur principale', { exact: true });
const secondSection = (page: Page) =>
  page.locator('.config-section').nth(1).getByRole('checkbox', { name: 'Collections', exact: true });

async function open(page: Page) {
  await page.goto('/admin/settings/storefront');
  await expect(radio(page, 'Classique JLSHOP')).toBeVisible({ timeout: 60_000 });
}

test('les dispositions se prévisualisent sans toucher aux couleurs et ne sont appliquées que sur confirmation', async ({ page }) => {
  await open(page);
  const original = await primary(page).inputValue();
  const preview = page.frameLocator('iframe[title="Aperçu ordinateur"]').locator('.storefront').first();
  await expect(preview.locator('.hero')).toBeVisible();
  await expect(async () => {
    await radio(page, 'Achat express').check();
    await expect(preview.locator('.hero')).toHaveClass(/hero-compact/, { timeout: 1000 });
  }).toPass();
  await expect(preview).toHaveCSS('--ink', original);
  await expect(page.getByRole('button', { name: 'Enregistrer la configuration' })).toHaveCount(0);

  await radio(page, 'Collections en avant').check();
  await expect(preview.locator('.hero')).not.toHaveClass(/hero-compact/);
  await expect(secondSection(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Appliquer la disposition' }).click();
  await expect(secondSection(page)).toBeChecked();
  await expect(primary(page)).toHaveValue(original);
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await open(page);
  await expect(secondSection(page)).toBeChecked();
  await expect(primary(page)).toHaveValue(original);
});

test('enregistrer une autre modification ne conserve pas une disposition seulement prévisualisée', async ({ page }) => {
  await open(page);
  await openTab(page, 'Identité');
  await page.getByLabel('Nom de la boutique', { exact: true }).fill('Boutique personnalisée');
  await openTab(page, 'Dispositions');
  await radio(page, 'Nouveautés en avant').check();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await open(page);
  await expect(page.getByLabel('Nom de la boutique', { exact: true })).toHaveValue('Boutique personnalisée');
  await expect(page.locator('.config-section').nth(1).getByRole('checkbox', { name: 'Meilleures ventes' })).toBeVisible();
});

test('je crée, applique et supprime ma disposition', async ({ page }) => {
  await open(page);
  const builder = page.getByRole('group', { name: 'Ma disposition' });
  await expect(async () => {
    await page.getByRole('button', { name: 'Créer ma disposition' }).click();
    await expect(builder).toBeVisible({ timeout: 1000 });
  }).toPass();
  await builder.getByRole('button', { name: 'Enregistrer ma disposition' }).click();
  await expect(builder.getByRole('alert')).toHaveText('Donne un nom à ta disposition.');
  await builder.getByLabel('Nom de ma disposition').fill('Soldes');
  await builder.getByRole('button', { name: 'Monter Collections' }).click();
  await builder.getByRole('checkbox', { name: 'FAQ' }).uncheck();
  await builder.getByRole('checkbox', { name: 'Bannière courte' }).check();
  await builder.getByRole('button', { name: 'Enregistrer ma disposition' }).click();
  await expect(radio(page, 'Soldes')).toBeChecked();

  await open(page);
  await radio(page, 'Soldes').check();
  await page.getByRole('button', { name: 'Appliquer la disposition' }).click();
  await expect(secondSection(page)).toBeChecked();
  await page.getByRole('button', { name: 'Supprimer la disposition' }).click();
  await expect(radio(page, 'Soldes')).toHaveCount(0);
});
