import { expect, test } from '@playwright/test';
import {
  backPrinting,
  condensedWidth,
  flockLayout,
  turnTransform,
  minTextScale,
  textWidth,
} from '../src/commerce/back-printing';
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
    for (const [name, below] of [['MBAPPE', ''], ['MBAPPE-LOTTIN', 'ALLEZ LES BLEUS 2026']]) {
      const layout = flockLayout(place, { name, number: '88', below, scale: 1.2 });
      for (const line of [name, below]) {
        const width =
          condensedWidth(line, layout.textSize, layout.maxWidth) ??
          textWidth(line) * layout.textSize;
        expect(width).toBeLessThan(place.torso);
      }
      expect(layout.x - place.torso / 2).toBeGreaterThanOrEqual(0);
      expect(layout.x + place.torso / 2).toBeLessThanOrEqual(place.width);
      expect(layout.nameY - layout.textSize * 0.71).toBeGreaterThan(place.top);
      expect(layout.belowY).toBeLessThan(place.bottom);
      // Même espace au-dessus et au-dessous du numéro (hors inscription imprimée).
      if (!place.hasWordmark)
        expect(layout.numberY - layout.numberSize * 0.71 - layout.nameY).toBeCloseTo(
          layout.belowY - layout.textSize * 0.71 - layout.numberY,
          5,
        );
    }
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

test('le texte du bas a la même taille que le nom, sans le réduire beaucoup ni déborder', async ({ page }) => {
  await page.goto('/produit/france-domicile');
  const overlay = page.locator('.flock-overlay');
  const name = overlay.locator('[data-line="name"]');
  const below = overlay.locator('[data-line="below"]');
  const size = async () => Number(await name.getAttribute('font-size'));
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Nom', { exact: true }).fill('MBAPPE');
  await page.getByLabel('Ajouter un numéro').check();
  await page.getByLabel('Numéro', { exact: true }).fill('7');
  const full = await size();
  await page.getByLabel('Ajouter un texte sous le numéro').check();
  const input = page.getByLabel('Texte sous le numéro', { exact: true });
  await input.fill('ALLEZ');
  expect(await size()).toBe(full);
  await input.fill('ALLEZ LES BLEUS 2026');
  await expect(below).toHaveText('ALLEZ LES BLEUS 2026');
  expect(await size()).toBeGreaterThanOrEqual(full * minTextScale - 0.01);
  await expect(below).toHaveAttribute('font-size', String(await size()));
  // Rendu réel : le texte reste dans la largeur prévue pour le dos.
  const src = decodeURIComponent((await page.locator('.gallery-photo img').getAttribute('src'))!);
  const place = backPrinting(src.match(/\/images\/wix-catalog\/[0-9a-f]+\.webp/)![0])!;
  const drawn = await below.evaluate((element: SVGTextElement) => element.getBBox().width);
  expect(drawn).toBeLessThan(place.torso * 0.86);
});

test('PSG domicile : le flocage reste centré sur le dos, manches longues comprises', () => {
  // Axe du dos relevé à l'œil sur ces deux vues de trois quarts.
  for (const [id, axis] of [
    ['617d588d5308717fb664db99', 424],
    ['9623c46abf8a86477181622f', 423],
  ] as const) {
    const place = backPrinting(`/images/wix-catalog/${id}.webp`);
    expect(place, id).not.toBeNull();
    expect(Math.abs(place!.x - axis), id).toBeLessThanOrEqual(6);
  }
});

test('maillot de trois quarts : le flocage suit la pente du dos', () => {
  const places = catalogue
    .flatMap((product) => product.gallery ?? [])
    .flatMap((photo) => backPrinting(photo) ?? []);
  const turned = places.find((place) => (place.slope ?? 0) > 5)!;
  const angle = (y: number) => Number(/skewY\((-?[\d.]+)\)/.exec(turnTransform(turned, 0, y)!)![1]);
  // Elle descend vers la droite, un peu plus en bas qu'en haut.
  expect(angle(turned.top)).toBeGreaterThan(0);
  expect(angle(turned.bottom)).toBeGreaterThan(angle(turned.top));
  expect(turnTransform(places.find((place) => place.slope === undefined)!, 10, 20)).toBeUndefined();
});
