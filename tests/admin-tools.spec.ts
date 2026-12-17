import { expect, test } from '@playwright/test';
import { toCsv } from '../src/commerce/csv';
import { applyDiscount } from '../src/commerce/discount';

test('l’export tableur neutralise les formules et garde la virgule décimale', () => {
  expect(toCsv([['=2+2', 'Léa "L"', 30.99]])).toBe('"\'=2+2";"Léa ""L""";"30,99"');
});

test('commandes : filtre par statut, changement groupé et export', async ({ page }) => {
  await page.goto('/admin/commandes');
  const filters = page.getByRole('group', { name: 'Filtrer les commandes' });
  const rows = page.locator('.order-row');
  await expect(async () => {
    await filters.getByRole('button', { name: /^À transmettre/ }).click();
    await expect(rows).toHaveCount(2, { timeout: 1000 });
  }).toPass();
  await rows.nth(0).getByRole('checkbox').check();
  await rows.nth(1).getByRole('checkbox').check();
  await page.getByLabel('Passer la sélection au statut').selectOption('Expédiée');
  await expect(rows).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter en CSV' }).click();
  expect((await download).suggestedFilename()).toBe('commandes-jlshop.csv');
});

test('un produit en rupture ne peut plus être ajouté au panier', async ({ page }) => {
  await page.goto('/admin/produits');
  const soldOut = page.getByRole('checkbox', { name: 'En rupture de stock' });
  const filter = page.getByRole('group', { name: 'Filtrer le catalogue' }).getByRole('button', { name: /^En rupture/ });
  await expect(async () => {
    await soldOut.check();
    await page.getByRole('button', { name: 'Enregistrer le produit' }).click();
    await expect(filter).toContainText('1', { timeout: 1000 });
  }).toPass();
  await page.goto('/produit/psg-domicile');
  await expect(page.getByRole('button', { name: 'En rupture de stock' })).toBeDisabled();
});

test('expéditions : la file prépare le formulaire', async ({ page }) => {
  await page.goto('/admin/expeditions');
  await expect(async () => {
    await page.getByRole('button', { name: 'Préparer JL-1001' }).click();
    await expect(page.getByLabel('Référence commande')).toHaveValue('JL-1001', { timeout: 1000 });
  }).toPass();
  await expect(page.getByLabel('Nom du destinataire')).toHaveValue('Camille Martin');
  await expect(page.getByLabel('Commande à associer')).toHaveValue('JL-1001');
});

test('messages : je garde mes réponses rapides', async ({ page }) => {
  await page.goto('/admin/messages');
  const reply = page.getByRole('textbox', { name: /^Répondre à/ });
  await expect(reply).toBeVisible({ timeout: 30_000 });
  await page.getByText('Mes réponses rapides').click();
  await reply.fill('Votre maillot arrive jeudi.');
  await page.getByRole('button', { name: 'Garder comme réponse rapide' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Votre maillot arrive jeudi.', exact: true })).toBeVisible();
});

test('le mode sombre de l’administration est conservé et ne touche pas la boutique', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/admin');
  const dark = page.getByRole('group', { name: 'Apparence de l’administration' }).getByRole('button', { name: 'Sombre' });
  await expect(async () => {
    await dark.click();
    await expect(dark).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
  }).toPass();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
});

test('la réduction choisie s’affiche sur la fiche, et se retire', async ({ page }) => {
  await page.goto('/admin/produits');
  const discount = page.getByLabel('Montant de la réduction');
  const save = page.getByRole('button', { name: 'Enregistrer le produit' });
  await expect(async () => {
    await discount.fill('10');
    await save.click();
    await expect(page.getByRole('status')).toHaveText('Produit enregistré.', { timeout: 1000 });
  }).toPass();
  await page.goto('/produit/psg-domicile');
  await expect(page.locator('.price-saving')).toHaveText(/10,00/);
  await expect(page.locator('.price-main')).toContainText('20');
  await expect(page.locator('.product-price-panel del')).toHaveText(/30,99/);

  await page.goto('/admin/produits');
  await expect(discount).toHaveValue('10');
  await expect(async () => {
    await discount.fill('');
    await save.click();
    await expect(page.getByRole('status')).toHaveText('Produit enregistré.', { timeout: 1000 });
  }).toPass();
  await page.goto('/produit/psg-domicile');
  await expect(page.locator('.price-main')).toContainText('30');
  await expect(page.locator('.product-price-panel del')).toHaveCount(0);
});

test('la fiche produit affiche la réduction dans l’unité choisie', async ({ page }) => {
  await page.goto('/admin/produits');
  const unit = page.getByLabel('Affichée en');
  await expect(async () => {
    await page.getByLabel('Montant de la réduction').fill('10');
    await unit.selectOption('percent');
    await page.getByRole('button', { name: 'Enregistrer le produit' }).click();
    await expect(page.getByRole('status')).toHaveText('Produit enregistré.', { timeout: 1000 });
  }).toPass();
  await expect(unit).toHaveValue('percent');
  await page.goto('/produit/psg-domicile');
  await expect(page.locator('.price-saving')).toHaveText(/^−\d+ %$/);
});

test('la réduction se déduit du prix saisi', () => {
  expect(applyDiscount(30.99, 'percent', 75)).toEqual({ price: 7.75, previousPrice: 30.99 });
  expect(applyDiscount(90.99, 'amount', 60)).toEqual({ price: 30.99, previousPrice: 90.99 });
  expect(applyDiscount(30.99, 'amount', 0)).toEqual({ price: 30.99, previousPrice: 0 });
});

test('le suivi détaille le flocage choisi et son contenu', async ({ page }) => {
  await page.goto('/produit/france-domicile');
  await page.getByText('M', { exact: true }).click();
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Nom', { exact: true }).fill('Mbappé');
  await page.getByLabel('Ajouter un numéro').check();
  await page.getByLabel('Numéro', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await page.getByRole('link', { name: 'Passer la commande' }).click();
  await page.getByLabel('Nom complet').fill('Personne Test');
  await page.getByLabel('Adresse e-mail', { exact: true }).fill('test@example.test');
  await page.getByLabel('Adresse', { exact: true }).fill('12 rue du Stade');
  await page.getByLabel('Code postal', { exact: true }).fill('75011');
  await page.getByLabel('Ville', { exact: true }).fill('Paris');
  await page.getByRole('button', { name: 'Confirmer la commande fictive' }).click();
  const options = page.getByRole('list', { name: 'Options choisies' });
  await expect(options).toContainText('Nom floqué');
  await expect(options).toContainText('MBAPPÉ');
  await expect(options).toContainText('Numéro floqué');
  await expect(options).toContainText('10');
  await expect(options).toContainText('+2,50');
});

test('aucun ancien prix à 90,99 € n’est barré sur la boutique', async ({ page }) => {
  await page.goto('/produit/psg-domicile');
  await expect(page.locator('.product-price-panel del')).toHaveCount(0);
  await page.goto('/catalogue');
  await expect(page.locator('del', { hasText: '90,99' })).toHaveCount(0);
});

test('le flocage est offert dès 3 maillots dans le panier', async ({ page }) => {
  await page.goto('/produit/france-domicile');
  await page.getByText('M', { exact: true }).click();
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Nom', { exact: true }).fill('Mbappé');
  await expect(page.locator('.flock-offer')).toContainText('à partir de 3 maillots');
  await page.getByRole('button', { name: /Ajouter au panier/ }).click();
  await page.goto('/panier');
  await expect(page.locator('.flock-offer')).toContainText('Plus que 2 maillots');
  const before = await page.locator('.checkout-panel .spread').first().textContent();
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click().catch(() => {});
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click().catch(() => {});
  await expect(page.locator('.flock-offer')).toContainText('Flocage offert');
  await expect(page.locator('.checkout-panel .spread').first()).not.toHaveText(before ?? '');
});

test('le CMS coupe le prix barré et le message du flocage offert', async ({ page }) => {
  const struck = '/produit/psg-domicile';
  await page.goto('/admin/produits');
  await expect(async () => {
    await page.getByLabel('Montant de la réduction').fill('10');
    await page.getByRole('button', { name: 'Enregistrer le produit' }).click();
    await expect(page.getByRole('status')).toHaveText('Produit enregistré.', { timeout: 1000 });
  }).toPass();
  await page.goto(struck);
  await expect(page.locator('.product-price-panel del')).toHaveCount(1);
  await page.goto('/produit/france-domicile');
  await expect(page.locator('.flock-offer')).toBeVisible();

  await page.goto('/admin/settings/storefront?onglet=fonctionnalites');
  await page.getByLabel('Prix barrés (ancien prix et réduction)').uncheck();
  await page.getByLabel('Flocage offert dès 3 maillots').uncheck();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuration enregistrée' })).toBeVisible();

  await page.goto(struck);
  await expect(page.locator('.product-price-panel del')).toHaveCount(0);
  await page.goto('/produit/france-domicile');
  await expect(page.locator('.flock-offer')).toHaveCount(0);
  await page.getByText('M', { exact: true }).click();
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Nom', { exact: true }).fill('Mbappé');
  await page.locator('.qty button').last().click();
  await page.locator('.qty button').last().click();
  await expect(page.locator('.buy-cta')).toContainText('100,47');
});
