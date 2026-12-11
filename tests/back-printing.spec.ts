import { expect, test } from '@playwright/test';
import { backPrinting, flockLayout } from '../src/commerce/back-printing';
import { products as catalogue } from '../src/commerce/data';

const products = [
  ['france-entrainement', true],
  ['france-domicile', false],
  ['kit-enfant-equipe-de-france-domicile', false],
  ['retro-france-domicile-1998', false],
  ['kit-bebes-equipe-de-france', false],
  ['avant-match-equipe-de-france-jacquemus', true],
] as const;

for (const [id, printedName] of products) {
  test(`flocage au dos : ${id}`, async ({ page }) => {
    await page.goto('/produit/' + id);
    // Les libellés des options sont lus dans le formulaire de personnalisation.
    await page.getByRole('checkbox', { name: /nom/i }).first().check();
    await page.getByRole('checkbox', { name: /numéro/i }).first().check();
    const overlay = page.locator('.flock-overlay');
    await expect(overlay).toBeVisible();
    await expect(overlay.locator('text')).toHaveCount(printedName ? 1 : 2);
    await expect(overlay).toContainText('10');
    if (printedName) await expect(overlay).not.toContainText('VOTRE NOM');
    await expect(page.locator('.gallery-count')).toHaveText(/2\s*\//);
    await page.locator('.gallery-photo').screenshot({ path: `test-results/flocage-${id}.png` });
  });
}

// Face et dos sur la même image, ou flocage déjà imprimé : aucun aperçu.
for (const id of ['psg-jordan', 'psg-back2back-26-champions-d-europe']) {
  test(`pas d’aperçu sur une photo déjà floquée : ${id}`, async ({ page }) => {
    await page.goto('/produit/' + id);
    await page.getByRole('checkbox', { name: /nom/i }).first().check();
    await page.getByRole('checkbox', { name: /numéro/i }).first().check();
    await expect(page.getByText('Pas d’aperçu du flocage')).toBeVisible();
    await expect(page.locator('.flock-overlay')).toHaveCount(0);
  });
}

test('manches longues : l’aperçu choisit la photo du dos', async ({ page }) => {
  await page.goto('/produit/copie-de-maillot-retro-manchester-united-exterieur-2018-19-jl-shop');
  await page.getByRole('checkbox', { name: /numéro/i }).first().check();
  await expect(page.locator('.flock-overlay')).toBeVisible();
  await expect(page.locator('.gallery-count')).toHaveText(/3\s*\//);
});

test('chaque photo de dos garde le flocage à l’intérieur du maillot', () => {
  const places = catalogue
    .flatMap((product) => product.gallery ?? [])
    .flatMap((photo) => backPrinting(photo) ?? []);
  expect(places.length).toBeGreaterThan(300);
  for (const place of places) {
    const layout = flockLayout(place, { name: 'MBAPPE-LOTTIN', number: '88', below: 'ALLEZ', scale: 1.2 });
    // Largeur estimée du texte (police étroite) : elle tient dans le dos.
    expect(layout.textSize * 13 * 0.62).toBeLessThanOrEqual(place.torso);
    expect(layout.x - place.torso / 2).toBeGreaterThanOrEqual(0);
    expect(layout.x + place.torso / 2).toBeLessThanOrEqual(place.width);
    expect(layout.nameY - layout.textSize / 2).toBeGreaterThan(place.top);
    expect(layout.belowY + layout.textSize / 2).toBeLessThan(place.bottom);
  }
});

test('les ensembles maillot + short sont centrés sur le maillot', () => {
  // Maillot à gauche, short à droite : le centre du dos reste près du tiers.
  const set = catalogue.find((product) => /ensemble/i.test(product.name) && /portugal/i.test(product.name));
  const places = (set?.gallery ?? []).flatMap((photo) => backPrinting(photo) ?? []);
  for (const place of places) expect(place.x / place.width).toBeGreaterThan(0.29);
});

test('mode sombre : les couleurs du flocage ne sont pas inversées', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/produit/france-domicile');
  await page.getByRole('checkbox', { name: /numéro/i }).first().check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.flock-overlay')).toHaveCSS('filter', /invert/);
});
