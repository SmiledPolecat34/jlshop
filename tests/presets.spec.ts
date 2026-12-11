import { expect, test, type Page } from '@playwright/test';
import { openTab } from './tabs';

const accent = (page: Page) => page.getByLabel('Couleur d’accent', { exact: true });
const palette = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Palettes' }).getByRole('button', { name: new RegExp('^' + name) });

async function openPresets(page: Page) {
  await page.goto('/admin/settings/storefront');
  await openTab(page, 'Presets');
}

test('un preset JL s’applique en un clic, retient les changements et se rétablit', async ({ page }) => {
  await openPresets(page);
  for (const name of ['JL Toretto', 'JL Goldo', 'JL Blouno', 'JL Verdo'])
    await expect(palette(page, name)).toBeVisible();
  const original = await accent(page).inputValue();
  await palette(page, 'JL Toretto').click();
  await expect(accent(page)).toHaveValue('#b91c1c');
  await expect(page.getByLabel('Nom du preset')).toHaveValue('JL Toretto');

  await page.getByRole('button', { name: 'Revenir à mes couleurs' }).click();
  await expect(accent(page)).toHaveValue(original);
  await palette(page, 'JL Toretto').click();

  // Enregistrement automatique dans le preset actif.
  await accent(page).fill('#8b1a1a');
  await palette(page, 'JL Blouno').click();
  await expect(accent(page)).toHaveValue('#1d4ed8');
  await openPresets(page);
  await palette(page, 'JL Toretto').click();
  await expect(accent(page)).toHaveValue('#8b1a1a');

  await page.getByRole('button', { name: 'Rétablir les couleurs d’origine' }).click();
  await expect(accent(page)).toHaveValue('#b91c1c');
});

test('un preset personnel garde les deux fonds et suit les changements', async ({ page }) => {
  await openPresets(page);
  const background = page.getByLabel('Fond de la page', { exact: true });
  const cards = page.getByLabel('Cartes, menus et fenêtres', { exact: true });
  const name = page.getByLabel('Nom du preset');
  await background.fill('#fdf3e1');
  await cards.fill('#fbeed5');
  await name.fill('Rose');
  await page.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  await background.fill('#f7f0f0');
  await cards.fill('#f1e5e5');

  await openPresets(page);
  await expect(palette(page, 'Rose')).toHaveCount(1);
  await palette(page, 'JL Goldo').click();
  await expect(background).toHaveValue('#fafaf9');
  await palette(page, 'Rose').click();
  await expect(background).toHaveValue('#f7f0f0');
  await expect(cards).toHaveValue('#f1e5e5');
  await expect(name).toHaveValue('Rose');

  await page.getByRole('button', { name: 'Supprimer le preset' }).click();
  await expect(palette(page, 'Rose')).toHaveCount(0);
});

test('la notification disparaît seule', async ({ page }) => {
  await openPresets(page);
  await page.getByLabel('Nom du preset').fill('Été');
  await page.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  const notice = page.getByText('Preset enregistré sur cet appareil.');
  await expect(notice).toBeVisible();
  await expect(notice).toBeHidden({ timeout: 4500 });
});

test('un nouveau preset ne modifie pas le précédent', async ({ page }) => {
  await openPresets(page);
  await palette(page, 'JL Goldo').click();
  await page.getByRole('button', { name: 'Nouveau preset' }).click();
  await expect(page.getByLabel('Nom du preset')).toHaveValue('');
  await accent(page).fill('#7a2d8f');
  await page.getByLabel('Nom du preset').fill('Violet');
  await page.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  await accent(page).fill('#5b2380');
  await palette(page, 'JL Goldo').click();
  await expect(accent(page)).toHaveValue('#855309');
  await palette(page, 'Violet').click();
  await expect(accent(page)).toHaveValue('#5b2380');
});

test('je sélectionne plusieurs palettes pour les dupliquer, puis les supprimer', async ({ page }) => {
  await openPresets(page);
  const selection = page.getByRole('group', { name: 'Actions sur la sélection' });
  await page.getByRole('checkbox', { name: 'Sélectionner JL Goldo' }).check();
  await page.getByRole('checkbox', { name: 'Sélectionner JL Verdo' }).check();
  await expect(selection).toContainText('2 palettes sélectionnées');
  await selection.getByRole('button', { name: 'Dupliquer' }).click();
  await expect(palette(page, 'JL Goldo \\(copie\\)')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Sélectionner JL Goldo (copie)' }).check();
  await page.getByRole('checkbox', { name: 'Sélectionner JL Verdo (copie)' }).check();
  await selection.getByRole('button', { name: 'Supprimer la sélection' }).click();
  await selection.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(page.getByRole('button', { name: /\(copie\)/ })).toHaveCount(0);
});
