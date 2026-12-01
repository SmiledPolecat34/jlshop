import { expect, test } from '@playwright/test';
import { defaultConfig } from '../src/commerce/config';
import { demoOrders } from '../src/commerce/data';

test('répertoire fournisseur, WhatsApp fictif et association des nouvelles commandes', async ({
  page,
}) => {
  await page.goto('/admin/fournisseurs');
  await page.getByRole('button', { name: 'Ajouter un fournisseur' }).click();
  await page.getByLabel('Nom du fournisseur').fill('Atelier fictif');
  await page.getByLabel('Spécialité').fill('Tests maillots');
  await page.getByLabel('Numéro WhatsApp').fill('202 555 0123');
  await page
    .getByRole('button', { name: 'Enregistrer le fournisseur' })
    .click();
  await expect(
    page.getByText('Indique un numéro au format international, avec +.'),
  ).toBeVisible();
  await page.getByLabel('Numéro WhatsApp').fill('+1 (202) 555-0123');
  await page
    .getByRole('checkbox', { name: 'Maillot PSG Domicile 2 étoiles' })
    .check();
  await page
    .getByRole('button', { name: 'Enregistrer le fournisseur' })
    .click();
  await expect(page.getByText('Fournisseur enregistré.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Modifier Atelier fictif' }).click();
  await expect(page.getByLabel('Numéro WhatsApp')).toHaveValue('+12025550123');
  await expect(
    page.getByRole('checkbox', { name: 'Maillot PSG Domicile 2 étoiles' }),
  ).toBeChecked();
  await page.getByLabel('Numéro WhatsApp').fill('+1 202 555 0109');
  await page
    .getByRole('button', { name: 'Enregistrer le fournisseur' })
    .click();

  await page.goto('/produit/psg-domicile');
  await page.getByText('M', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.goto('/commande');
  await page.getByLabel('Nom complet').fill('Client Fictif');
  await page
    .getByLabel('Adresse e-mail', { exact: true })
    .fill('client@example.test');
  await page.getByLabel('Code postal (facultatif)').fill('59000');
  await page
    .getByRole('button', { name: 'Confirmer la commande fictive' })
    .click();
  await expect(page.getByText(/Commande fictive confirmée/)).toBeVisible();
  const id = new URL(page.url()).searchParams.get('id')!;
  await page.goto('/admin/commandes?id=' + id);
  await expect(page.getByText('WhatsApp fictif · +12025550109')).toBeVisible();
  await page.getByRole('button', { name: 'Préparer le message' }).click();
  await page.getByRole('button', { name: 'Simuler WhatsApp' }).click();
  await expect(
    page.getByText(/Ouverture WhatsApp simulée. Destinataire \+12025550109/),
  ).toBeVisible();

  await page.goto('/admin/fournisseurs');
  await page.getByRole('button', { name: 'Supprimer Atelier fictif' }).click();
  await page.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(page.getByText('Fournisseur supprimé.')).toBeVisible();
  await page.goto('/admin/produits');
  await expect(page.getByLabel('Fournisseur associé')).toHaveValue('');
  await page.goto('/admin/commandes?id=' + id);
  await expect(
    page.getByRole('option', { name: 'Atelier fictif (supprimé)' }),
  ).toBeAttached();
});

test('un destinataire homonyme exige une sélection et le code postal confirme la suggestion', async ({
  page,
}) => {
  await page.goto('/admin/expeditions');
  await page.getByLabel('Numéro de suivi').fill('TEST590001');
  await page.getByLabel('Transporteur').fill('Chronopost');
  await page.getByLabel('Nom du destinataire').fill('Martin Camille');
  await expect(page.getByLabel('Commande à associer')).toHaveValue('');
  await expect(
    page.getByText('JL-1001 · Camille Martin', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('JL-1006 · Camille Martin', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Valider l’expédition' }).click();
  await expect(
    page.getByText(
      'Vérifie les indices et sélectionne manuellement une commande.',
    ),
  ).toBeVisible();
  await page.getByLabel('Code postal', { exact: true }).fill('75019');
  await expect(page.getByLabel('Commande à associer')).toHaveValue('JL-1006');
  await page.getByRole('button', { name: 'Valider l’expédition' }).click();
  await page.getByRole('link', { name: 'Voir le suivi client' }).click();
  await expect(
    page.getByRole('link', { name: 'Suivi chez Chronopost' }),
  ).toHaveAttribute('href', 'https://www.chronopost.fr/fr/suivi-colis');
  await page.goto('/admin/expeditions?id=JL-1001');
  await page.getByLabel('Numéro de suivi').fill('test 590001');
  await page.getByLabel('Transporteur').fill('Chronopost');
  await page.getByRole('button', { name: 'Valider l’expédition' }).click();
  await expect(
    page.getByText('Ce numéro est déjà associé à une autre commande.'),
  ).toBeVisible();
});

test('bibliothèque multiclub, comparaison au clavier et provenance sur la fiche', async ({
  page,
}) => {
  await page.goto('/admin/catalog-assistant');
  await page.getByLabel('Club ou sélection').selectOption('Bayern Munich');
  await page.getByRole('button', { name: 'Simuler la recherche' }).click();
  await expect(page.getByText('2 photo(s)')).toBeVisible();
  await page.getByRole('checkbox', { name: /Bayern.*planche JLSHOP/ }).check();
  await page.getByRole('button', { name: 'Uniformiser les visuels' }).click();
  await expect(page.getByText('Après · 800 × 800 · WebP')).toBeVisible();
  await page.getByRole('button', { name: 'Vue avec curseur' }).click();
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.getByRole('slider')).toHaveValue('51');
  await page.getByLabel('Je confirme les droits').check();
  await page.getByRole('button', { name: 'Simuler l’import Shopify' }).click();
  await expect(
    page.getByText(/Le catalogue local a été mis à jour/),
  ).toBeVisible();
  await page.goto('/produit/bayern-domicile');
  await expect(
    page.getByText(/Photo d’illustration. Le modèle ou la saison/),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Crédit photo', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Crédits photos', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Photo originale' }).first(),
  ).toBeVisible();
});

test('navigation et filtres sur mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Clubs', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Clubs', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Filtres/ }).click();
  await page
    .getByRole('group', { name: 'Équipe' })
    .getByRole('button', { name: 'Paris Saint-Germain' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Supprimer le filtre Équipe' }),
  ).toBeVisible();
  await expect(page.getByText('3 article(s)')).toBeVisible();
  await page
    .getByRole('button', { name: 'Supprimer le filtre Équipe' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Supprimer le filtre Équipe' }),
  ).toHaveCount(0);
});

test('la barre latérale reste stable au survol et le tri s’utilise au clavier', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/catalogue');
  const sidebar = page.getByRole('complementary', {
    name: 'Affiner la sélection',
  });
  const original = await sidebar.boundingBox();
  const shadow = await sidebar.evaluate(
    (panel) => getComputedStyle(panel).boxShadow,
  );
  await sidebar.hover({ position: { x: 24, y: 24 } });
  expect(await sidebar.boundingBox()).toEqual(original);
  await expect(sidebar).toHaveCSS('box-shadow', shadow);

  const sort = page.locator('.catalog-sort summary');
  await sort.press('Enter');
  await page.getByRole('button', { name: 'Prix croissant' }).press('Enter');
  await expect(page).toHaveURL(/tri=prix-asc/);
  await expect(sort).toBeFocused();
  await sort.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Prix croissant' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await sort.press('Escape');
  await expect(page.getByRole('group', { name: 'Trier' })).toBeHidden();

  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await nav.getByText('Offres', { exact: true }).hover();
  await expect(nav.getByText('Livraison offerte dès 60 €')).toBeVisible();
});

test('les préférences existantes sont conservées et les nouveaux réglages sont ajoutés', async ({
  page,
}) => {
  const legacyConfig: Record<string, unknown> = {
    ...defaultConfig,
    name: 'JL Historique',
    features: { ...defaultConfig.features, favorites: false },
  };
  delete legacyConfig.editorial;
  delete legacyConfig.quickNavigation;
  delete (legacyConfig.features as Record<string, unknown>).leagueNav;
  const legacyOrder = { ...demoOrders[0], postalCode: undefined };
  await page.addInitScript(
    (state) => {
      if (!localStorage.getItem('jlshop-demo-v1')) {
        localStorage.setItem(
          'jlshop-demo-v1',
          JSON.stringify({ state, version: 0 }),
        );
      }
    },
    {
      config: legacyConfig,
      orders: [legacyOrder],
      overrides: { 'psg-domicile': { price: 32 } },
    },
  );
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'JL Historique — Accueil' }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Championnats' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Favoris', exact: true }),
  ).toHaveCount(0);
  await page.goto('/produit/psg-domicile');
  await expect(page.locator('.product-price-panel')).toContainText('32,00');
  await page.goto('/admin/expeditions');
  await page.getByLabel('Nom du destinataire').fill('Camille Martin');
  await page.getByLabel('Code postal', { exact: true }).fill('75011');
  await expect(page.getByLabel('Commande à associer')).toHaveValue('JL-1001');
});

test('le catalogue complet utilise des photos locales chargées', async ({
  page,
}) => {
  await page.goto('/catalogue');
  const cards = page.locator('.product-card');
  await expect(cards).toHaveCount(14);
  const images = cards.locator('img');
  await expect(images).toHaveCount(14);
  const dimensions = await images.evaluateAll(async (elements) =>
    Promise.all(
      elements.map(async (element) => {
        const image = element as HTMLImageElement;
        image.loading = 'eager';
        await image.decode();
        return [
          image.naturalWidth,
          image.naturalHeight,
          image.getAttribute('src'),
        ];
      }),
    ),
  );
  expect(
    dimensions.every(
      ([width, height, src]) =>
        width === 800 && width === height && String(src).startsWith('/images/'),
    ),
  ).toBe(true);
});

test('la collection Nations filtre les pays et affiche leurs visuels découpés', async ({
  page,
}) => {
  await page.goto('/catalogue?collection=Nations');
  await expect(
    page.getByRole('heading', { name: 'Maillots des nations' }),
  ).toBeVisible();
  await expect(page.getByText('7 article(s)')).toBeVisible();
  await page.getByRole('button', { name: 'Amériques' }).click();
  await expect(page.locator('.country-teams').getByRole('button', { name: /^France/ })).toHaveCount(0);
  await page.locator('.country-teams').getByRole('button', { name: /^Brésil/ }).click();
  await expect(page.getByText('2 article(s)')).toBeVisible();
  await expect(page.locator('.product-card img').first()).toHaveAttribute(
    'src',
    '/images/collection-fournie/brazil-domicile.webp',
  );
  await page.locator('.country-teams').getByRole('button', { name: /^Brésil/ }).click();
  await expect(page.getByText('7 article(s)')).toBeVisible();
});

test('la recherche et le tiroir panier restent utilisables au clavier', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Rechercher un maillot' });
  await expect(search.getByRole('textbox')).toBeFocused();
  await search.getByRole('textbox').fill('Portugal');
  await expect(
    search.getByRole('link', { name: /Kit Enfant Portugal/ }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Rechercher', exact: true }),
  ).toBeFocused();
  await page.getByRole('button', { name: /Panier, 0/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Mon panier' });
  await expect(drawer.getByText('Ton panier est vide')).toBeVisible();
  await drawer.getByRole('button', { name: 'Fermer' }).click();
  await page.goto('/produit/psg-domicile');
  await page.getByText('M', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.getByRole('button', { name: /Panier, 1/ }).click();
  await drawer.getByRole('button', { name: 'Augmenter la quantité' }).click();
  await expect(drawer.locator('output')).toHaveText('2');
  await drawer.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(page).toHaveURL(/\/panier$/);
  await expect(page.getByLabel('Quantité', { exact: true })).toHaveText('2');
});
