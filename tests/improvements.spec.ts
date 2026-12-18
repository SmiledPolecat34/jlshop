import { expect, test } from '@playwright/test';
import { openTab } from './tabs';
import { defaultConfig } from '../src/commerce/config';
import { demoOrders, euros, products } from '../src/commerce/data';

test('les dispositions et presets personnalisés sont appliqués puis conservés', async ({
  page,
}) => {
  await page.goto('/admin/settings/storefront');
  const presets = page.locator('.cms-presets');
  const primary = page.getByLabel('Couleur principale', { exact: true });
  await expect(async () => {
    await page.getByRole('radio', { name: 'Collections en avant' }).check({ timeout: 2000 });
    await page.getByRole('button', { name: 'Appliquer la disposition' }).click();
    await expect(page.locator('.config-section').nth(1).getByRole('checkbox', { name: 'Collections', exact: true })).toBeChecked({ timeout: 1000 });
  }).toPass();
  await expect(primary).toHaveValue(defaultConfig.primary);
  await openTab(page, 'Presets');
  await primary.fill('#223344');
  await presets.getByLabel('Nom du preset').fill('Campagne été');
  await presets.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  await primary.fill('#334455');
  await page.reload();
  await presets.getByRole('button', { name: /^JL Goldo/ }).click();
  await expect(primary).toHaveValue('#1c1917');
  await presets.getByRole('button', { name: /^Campagne été/ }).click();
  await expect(primary).toHaveValue('#334455');
  await presets.getByRole('button', { name: 'Supprimer le preset' }).click();
  await expect(presets.getByRole('button', { name: /^Campagne été/ })).toHaveCount(0);
});

test('le CMS affiche les modifications dans les aperçus ordinateur et mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/admin/settings/storefront');
  const section = page.locator('.config-section').first();
  const desktop = page.frameLocator('iframe[title="Aperçu ordinateur"]');
  await expect(desktop.locator('.hero')).toBeVisible();
  await section.locator('textarea').fill('NOUVELLE COLLECTION');
  await expect(desktop.locator('.hero h1')).toContainText('NOUVELLE COLLECTION');
  const standardHeight = await desktop.locator('.hero').evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  await section.locator('select').selectOption('compact');
  await expect
    .poll(() => desktop.locator('.hero').evaluate(
      (element) => element.getBoundingClientRect().height,
    ))
    .toBeLessThan(standardHeight);
  await expect(page.getByRole('button', { name: 'Enregistrer la configuration' }))
    .toBeInViewport();
  await expect(page.getByRole('button', { name: 'Réinitialiser la configuration' }))
    .toBeInViewport();
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  const mobile = page.frameLocator('iframe[title="Aperçu mobile"]');
  await expect(mobile.locator('.hero h1')).toContainText('NOUVELLE COLLECTION');
  expect(await mobile.locator('body').evaluate(() => innerWidth)).toBe(390);
  await expect(mobile.locator('.mobile-menu')).toBeVisible();
  await page.getByRole('button', { name: 'Paysage', exact: true }).click();
  expect(await mobile.locator('body').evaluate(() => innerWidth)).toBe(844);
  await page.getByRole('button', { name: 'Tablette', exact: true }).click();
  const tablet = page.frameLocator('iframe[title="Aperçu tablette"]');
  expect(await tablet.locator('body').evaluate(() => innerWidth)).toBe(1024);
  await page.getByRole('button', { name: 'Portrait', exact: true }).click();
  expect(await tablet.locator('body').evaluate(() => innerWidth)).toBe(768);
});

test('le CMS enregistre les produits et les liens choisis', async ({ page }) => {
  await page.goto('/admin/settings/storefront?onglet=fonctionnalites');
  await page.getByLabel('Produits par page du catalogue').fill('6');
  const collectionSettings = page.locator('.cms-related').first();
  await collectionSettings.locator('summary').click();
  await collectionSettings.getByLabel('Page catalogue').selectOption('Nations');
  await collectionSettings.getByLabel('Nombre affiché pour cette page').fill('2');
  await collectionSettings.getByLabel('Rechercher un produit').fill('France Domicile 2026');
  await collectionSettings.getByLabel('Maillot France Domicile 2026', { exact: true }).check();
  await openTab(page, 'Dispositions');
  const bestsellers = page.locator('.config-section').filter({
    has: page.getByLabel('Meilleures ventes', { exact: true }),
  });
  await bestsellers.getByLabel('Rechercher un produit').fill('Colombie Domicile 26');
  await bestsellers.getByLabel('Maillot Colombie Domicile 26', { exact: true }).check();
  await bestsellers.getByLabel('Lien du bouton de la section').fill('/catalogue?collection=Nations');
  const pageLinks = page.locator('.cms-page-links');
  await pageLinks.getByRole('combobox').selectOption('catalogue');
  await pageLinks.getByLabel('Texte du bouton').fill('Découvrir le suivi');
  await pageLinks.getByLabel('Destination', { exact: true }).fill('/suivi');
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuration enregistrée' })).toBeVisible();
  await page.reload();
  await openTab(page, 'Fonctionnalités');
  await expect(page.getByLabel('Produits par page du catalogue')).toHaveValue('6');
  await page.goto('/catalogue');
  await expect(page.locator('.product-card')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'Découvrir le suivi' })).toHaveAttribute('href', '/suivi');
  await page.goto('/catalogue?collection=Nations');
  await expect(page.locator('.product-card')).toHaveCount(1);
  await expect(page.locator('.product-card').first()).toContainText('Maillot France Domicile 2026');
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Maillot Colombie Domicile 26' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Tout voir/ }).first()).toHaveAttribute('href', '/catalogue?collection=Nations');
});

test('un fournisseur peut recevoir une catégorie entière', async ({ page }) => {
  await page.goto('/admin/fournisseurs');
  await page.getByRole('button', { name: 'Ajouter un fournisseur' }).click();
  await page.getByLabel('Nom du fournisseur').fill('Atelier catégorie');
  await page.getByLabel('Toute la catégorie Survêtements').check();
  await page
    .getByRole('button', { name: 'Enregistrer le fournisseur' })
    .click();
  await expect(page.getByText('Fournisseur enregistré.')).toBeVisible();
  await page.getByRole('button', { name: 'Modifier Atelier catégorie' }).click();
  await expect(
    page.getByLabel('Toute la catégorie Survêtements'),
  ).toBeChecked();
  await expect(page.getByLabel('Toute la catégorie Maillots')).not.toBeChecked();
});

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
    .locator('summary')
    .filter({ hasText: /^Maillots/ })
    .locator('.muted')
    .click();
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
  await page
    .locator('summary')
    .filter({ hasText: /^Maillots/ })
    .locator('.muted')
    .click();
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
  await page.getByLabel('Adresse', { exact: true }).fill('3 place Rihour');
  await page.getByLabel('Code postal', { exact: true }).fill('59000');
  await page.getByLabel('Ville', { exact: true }).fill('Lille');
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
  await expect(page.getByText(/\d+ photo\(s\)/)).toBeVisible();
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
  // Le groupe « Équipe » est replié tant que le visiteur ne l'a pas ouvert.
  await page
    .locator('details.facet > summary')
    .filter({ hasText: /^Équipe$/ })
    .click();
  await page
    .getByRole('group', { name: 'Équipe' })
    .getByText('Clubs · Ligue 1', { exact: true })
    .click();
  await page
    .getByRole('group', { name: 'Équipe' })
    .getByRole('button', { name: 'Paris Saint-Germain' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Supprimer le filtre Équipe' }),
  ).toBeVisible();
  await expect(page.locator('.result-count')).toHaveText(
    products.filter(
      (item) =>
        item.collection === 'Clubs' && item.team === 'Paris Saint-Germain',
    ).length + ' article(s)',
  );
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
  expect(await cards.count()).toBeGreaterThan(14);
  const images = cards.locator('img');
  expect(
    (await images.count()) +
      (await cards.getByText('Photo indisponible', { exact: true }).count()),
  ).toBe(await cards.count());
  expect(
    await cards.locator('img[src*="wix-catalog"]').count(),
  ).toBeGreaterThan(0);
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
        Number(width) > 0 &&
        Number(height) > 0 &&
        // Les cartes passent par l'optimiseur de Next : le chemin local est en paramètre.
        decodeURIComponent(String(src)).includes('/images/'),
    ),
  ).toBe(true);
});

test('la collection Nations affiche des drapeaux ronds et filtre les produits', async ({
  page,
}) => {
  await page.goto('/catalogue?collection=Nations');
  await expect(
    page.getByRole('heading', { name: 'Maillots des nations' }),
  ).toBeVisible();
  const nations = products.filter((item) => item.league === 'Sélections');
  await expect(page.locator('.result-count')).toHaveText(
    nations.length + ' article(s)',
  );
  const countries = page.getByRole('region', { name: 'Explorer par pays' });
  const franceFlag = countries
    .getByRole('button', { name: /^France/ })
    .locator('.country-flag');
  await expect(franceFlag).toHaveAttribute('src', '/images/flags/fr.svg');
  await expect(franceFlag).toHaveCSS('border-radius', '50%');
  await expect.poll(() => franceFlag.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Amériques' }).click();
  await expect(
    page.locator('.country-teams').getByRole('button', { name: /^France/ }),
  ).toHaveCount(0);
  await page
    .locator('.country-teams')
    .getByRole('button', { name: /^Brésil/ })
    .click();
  await expect(
    countries.getByRole('button', { name: /^Brésil/ }).locator('.country-flag'),
  ).toHaveAttribute('src', '/images/flags/br.svg');
  await expect(page.locator('.result-count')).toHaveText(
    nations.filter((item) => item.team === 'Brésil').length + ' article(s)',
  );
  await expect(page.locator('.product-card img').first()).toHaveAttribute(
    'src',
    /images(\/|%2F)(wix-catalog|jlshop)(\/|%2F)/,
  );
  await page
    .locator('.country-teams')
    .getByRole('button', { name: /^Brésil/ })
    .click();
  await expect(page.locator('.result-count')).toHaveText(
    nations.length + ' article(s)',
  );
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
    search.getByRole('link', { name: /kit enfant portugal/i }),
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

test('menu et panier plein écran, filtres accessibles après défilement sur mobile', async ({
  page,
}) => {
  const viewport = { width: 390, height: 844 };
  await page.setViewportSize(viewport);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/catalogue?collection=Nations');
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.locator('#mobile-menu');
  await expect(menu).toBeVisible();
  expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await menu.getByRole('button', { name: /Panier/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Mon panier' });
  await expect(drawer).toBeVisible();
  expect(await drawer.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await drawer.getByRole('button', { name: 'Fermer' }).click();

  const toggle = page.locator('.filter-toggle');
  await toggle.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await toggle.click();
  const closeFilters = page.getByRole('button', { name: 'Fermer les filtres' });
  await expect(closeFilters).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(before);
  await page.evaluate(() => window.scrollBy(0, 100));
  await expect(closeFilters).toBeInViewport();
  await closeFilters.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('la galerie Wix affiche un aperçu et suit la souris ou le clavier en zoom', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const product = products.find(
    (item) => item.sourceUrl && /bresil.*2002/i.test(item.sourceUrl),
  );
  expect(product?.gallery?.length).toBeGreaterThan(1);
  await page.goto('/produit/' + product!.id);
  const image = page.locator('.detail-image img');
  await expect(image).toHaveAttribute('src', product!.gallery![0]);
  const secondPhoto = page.getByRole('button', { name: 'Photo 2', exact: true });
  await secondPhoto.hover();
  await expect(image).toHaveAttribute('src', product!.gallery![1]);
  await expect(secondPhoto).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('heading', { name: product!.name, exact: true }).hover();
  await expect(image).toHaveAttribute('src', product!.gallery![0]);
  await page.getByRole('button', { name: 'Photo suivante' }).click();
  await expect(image).toHaveAttribute('src', product!.gallery![1]);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  const zoom = page.getByRole('button', { name: 'Agrandir le maillot' });
  await zoom.press('Enter');
  const viewport = page.getByRole('group', { name: /Image agrandie/ });
  const photo = viewport.locator('.gallery-photo');
  await expect(viewport).toBeFocused();
  await expect(photo).toHaveCSS('transform', 'matrix(1.55, 0, 0, 1.55, 0, 0)');
  await viewport.press('ArrowRight');
  await expect(photo).toHaveAttribute('style', /transform-origin: 62% 50%/);
  const bounds = (await viewport.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.25);
  const pan = await photo.evaluate((element) => (element as HTMLElement).style.transformOrigin);
  expect(parseFloat(pan)).toBeCloseTo(80, 0);
  await viewport.press('Escape');
  await expect(zoom).toBeFocused();
  await expect(page.locator('.detail-image')).not.toHaveClass(/zoomed/);
});

test('le flocage mémorise les saisies par produit, même quand une option est décochée', async ({
  page,
}) => {
  const colombia = '/produit/colombie-domicile-26';
  await page.goto(colombia);
  const nameToggle = page.getByLabel('Ajouter un nom');
  const numberToggle = page.getByLabel('Ajouter un numéro');
  const name = page.getByLabel('Nom', { exact: true });
  const number = page.getByLabel('Numéro', { exact: true });
  const overlay = page.locator('.flock-overlay');

  await nameToggle.check();
  await name.fill('MARTIN');
  await numberToggle.check();
  await number.fill('12');
  await expect(overlay.getByText('MARTIN', { exact: true })).toBeVisible();
  await nameToggle.uncheck();
  await expect(overlay.getByText('MARTIN', { exact: true })).toHaveCount(0);
  await expect(overlay.getByText('12', { exact: true })).toBeVisible();

  await page.reload();
  await expect(numberToggle).toBeChecked();
  await expect(number).toHaveValue('12');
  await expect(overlay.getByText('12', { exact: true })).toBeVisible();
  await expect(nameToggle).not.toBeChecked();
  await nameToggle.check();
  await expect(name).toHaveValue('MARTIN');
  await expect(overlay.getByText('MARTIN', { exact: true })).toBeVisible();

  await page.goto('/produit/psg-domicile');
  await expect(nameToggle).not.toBeChecked();
  await expect(numberToggle).not.toBeChecked();
  await page.goto(colombia);
  await expect(name).toHaveValue('MARTIN');
  await nameToggle.uncheck();
  await page.getByText('M', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(page.getByText('Taille M · Version supporter · 12', { exact: true })).toBeVisible();
});

test('la taille et le texte sous le numéro persistent et le supplément arrive au panier', async ({
  page,
}) => {
  const product = products.find(({ id }) => id === 'colombie-domicile-26')!;
  await page.goto('/produit/' + product.id);
  const overlay = page.locator('.flock-overlay');
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Nom', { exact: true }).fill('MARTIN');
  const printedName = overlay.getByText('MARTIN', { exact: true });
  const getFontSize = async () => Number(await printedName.getAttribute('font-size'));
  // Une seule taille de flocage (la grande) : plus de choix proposé.
  await expect(page.getByText('Taille du flocage')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Petit', exact: true })).toHaveCount(0);

  const numberToggle = page.getByLabel('Ajouter un numéro');
  await numberToggle.check();
  await page.getByLabel('Numéro', { exact: true }).fill('12');
  const textToggle = page.getByLabel('Ajouter un texte sous le numéro');
  await textToggle.check();
  const textInput = page.getByLabel('Texte sous le numéro', { exact: true });
  await textInput.fill('ALLEZ LES BLEUS');
  const bottomText = overlay.getByText('ALLEZ LES BLEUS', { exact: true });
  await expect(bottomText).toHaveAttribute('font-size', String(await getFontSize()));
  expect(Number(await bottomText.getAttribute('y'))).toBeGreaterThan(
    Number(await overlay.getByText('12', { exact: true }).getAttribute('y')),
  );
  await numberToggle.uncheck();
  await expect(bottomText).toHaveCount(0);
  await expect(textToggle).toHaveCount(0);
  await numberToggle.check();

  await page.reload();
  await expect(textInput).toHaveValue('ALLEZ LES BLEUS');
  await expect(bottomText).toBeVisible();
  await page.getByText('M', { exact: true }).click();
  const add = page.getByRole('button', { name: 'Ajouter au panier' });
  await expect(add).toContainText(euros(product.price + 7.5));
  await textToggle.uncheck();
  await expect(add).toContainText(euros(product.price + 5));
  await textToggle.check();
  await add.click();
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(
    page.getByText('Taille M · Version supporter · MARTIN 12 · sous le numéro : ALLEZ LES BLEUS'),
  ).toBeVisible();
});

test.describe('galerie tactile', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('le doigt déplace la photo agrandie', async ({ context, page }) => {
    const product = products.find((item) => item.sourceUrl && /bresil.*2002/i.test(item.sourceUrl));
    await page.goto('/produit/' + product!.id);
    await page.getByRole('button', { name: 'Photo 2', exact: true }).tap();
    await expect(page.locator('.detail-image img')).toHaveAttribute('src', product!.gallery![1]);
    await page.getByRole('button', { name: 'Agrandir le maillot' }).tap();
    const viewport = page.locator('.gallery-viewport');
    const bounds = (await viewport.boundingBox())!;
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height / 2);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x - 65, y: y - 40 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pan = await viewport.locator('.gallery-photo').evaluate((element) => {
      return (element as HTMLElement).style.transformOrigin.split(' ').map(parseFloat);
    });
    expect(pan[0]).toBeGreaterThan(50);
    expect(pan[1]).toBeGreaterThan(50);
  });
});
