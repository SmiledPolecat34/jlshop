import { expect, test } from '@playwright/test';
import { openTab } from './tabs';

test('recherche, panier, commande, fournisseur et suivi après import PDF', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Rechercher un produit' })
    .fill('PSG domicile');
  await page
    .getByRole('button', { name: 'Rechercher', exact: true })
    .last()
    .click();
  await expect(page.locator('.result-count')).toContainText('article(s)');
  await page
    .getByRole('link', { name: 'Maillot PSG Domicile 2 étoiles', exact: true })
    .last()
    .click();
  await expect(
    page.getByRole('heading', { name: 'Maillot PSG Domicile 2 étoiles' }),
  ).toBeVisible();
  await page.getByText('M', { exact: true }).click();
  await page.getByLabel('Ajouter un nom').check();
  await page.getByLabel('Ajouter un numéro').check();
  await page.getByLabel('Nom', { exact: true }).fill('DEMO');
  await page.getByLabel('Numéro', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(page).toHaveURL(/\/panier$/);
  await page.reload();
  await expect(page.getByText('Taille M · Version supporter · DEMO 10')).toBeVisible();
  await page.getByRole('link', { name: 'Passer la commande' }).click();
  await page.getByLabel('Nom complet').fill('Personne Test');
  await page
    .getByLabel('Adresse e-mail', { exact: true })
    .fill('test@example.test');
  await page.getByLabel('Adresse', { exact: true }).fill('12 rue du Stade');
  await page.getByLabel('Code postal', { exact: true }).fill('75011');
  await page.getByLabel('Ville', { exact: true }).fill('Paris');
  await page
    .getByRole('button', { name: 'Confirmer la commande fictive' })
    .click();
  await expect(page.getByText(/Commande fictive confirmée/)).toBeVisible();
  const id = new URL(page.url()).searchParams.get('id')!;
  await page.goto('/admin/commandes');
  await page.getByRole('button', { name: new RegExp(id) }).click();
  await page.getByRole('button', { name: 'Préparer le message' }).click();
  await expect(page.getByLabel('Message WhatsApp')).toHaveValue(/DEMO 10/);
  await page.getByRole('button', { name: 'Simuler WhatsApp' }).click();
  await expect(page.getByText(/Ouverture WhatsApp simulée/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirmer la transmission' }).click();
  await expect(page.getByLabel('Statut')).toHaveValue('Transmise');
  await page.getByRole('link', { name: 'Renseigner une expédition' }).click();
  await page
    .getByLabel('Importer un bordereau PDF')
    .setInputFiles('public/bordereau-gofo-demo.pdf');
  await expect(page.getByLabel('Numéro de suivi')).toHaveValue(
    'GOFOFR20261201',
  );
  await expect(page.getByTitle('Prévisualisation du bordereau')).toBeVisible();
  await expect(page.getByLabel('Nom du destinataire')).toHaveValue(
    'Camille Martin',
  );
  await expect(page.getByLabel('Code postal', { exact: true })).toHaveValue(
    '75011',
  );
  await page.getByLabel('Référence commande').fill(id);
  await expect(
    page.getByText('Correspondance incertaine.', { exact: false }),
  ).toBeVisible();
  await page.getByLabel('Commande à associer').selectOption(id);
  await page.getByRole('button', { name: 'Valider l’expédition' }).click();
  await page.getByRole('button', { name: 'Simuler la notification' }).click();
  await expect(page.getByText(/Notification simulée/)).toBeVisible();
  await page.getByRole('link', { name: 'Voir le suivi client' }).click();
  await expect(page.getByText('GOFO · GOFOFR20261201')).toBeVisible();
  await expect(page.getByText('Expédiée')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Suivi chez GOFO' }),
  ).toHaveAttribute('href', 'https://www.gofo.com/fr/tracking-results/');
});

test('catalogue assisté par lots et configuration persistante', async ({
  page,
}) => {
  await page.goto('/admin/catalog-assistant');
  await page.getByLabel('Nom du maillot').fill('PSG domicile 2026/2027');
  await page.getByRole('button', { name: 'Simuler la recherche' }).click();
  await page.getByLabel('PSG domicile, deux étoiles', { exact: true }).check();
  await page.getByLabel('PSG Édition Jordan', { exact: true }).check();
  await page.getByRole('button', { name: 'Uniformiser les visuels' }).click();
  await expect(
    page.getByAltText('Après traitement sur fond blanc'),
  ).toHaveCount(2);
  await page.getByLabel('Fiche produit').last().selectOption('paris-enfant');
  await page.getByLabel('Je confirme les droits').check();
  await page.getByRole('button', { name: 'Simuler l’import Shopify' }).click();
  await expect(
    page.getByText(/Le catalogue local a été mis à jour/),
  ).toBeVisible();
  await page.goto('/produit/paris-enfant');
  await expect(page.getByAltText('Kit Paris Enfant').first()).toHaveAttribute(
    'src',
    /^data:image\/webp/,
  );
  await page.goto('/admin/settings/storefront');
  await openTab(page, 'Identité');
  await page.getByLabel('Nom de la boutique').fill('JL FOOT');
  await openTab(page, 'Presets');
  await page.getByLabel('Couleur d’accent', { exact: true }).fill('#f5da48');
  await openTab(page, 'Fonctionnalités');
  await page.getByRole('checkbox', { name: 'Favoris', exact: true }).uncheck();
  await page
    .getByRole('button', { name: 'Enregistrer la configuration' })
    .click();
  await expect(page.getByText('Configuration enregistrée.')).toBeVisible();
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'JL FOOT — Accueil' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Favoris', exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('.promo')).toHaveCSS(
    'background-color',
    'rgb(245, 218, 72)',
  );
});

for (const width of [375, 430, 768, 1440, 1920]) {
  test(
    'largeur ' + width + ' px sur la boutique et l’administration',
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
      for (const [name, path] of [
        ['boutique', '/'],
        ['catalogue', '/catalogue'],
        ['nations', '/catalogue?collection=Nations'],
        ['produit', '/produit/psg-domicile'],
        ['administration', '/admin/commandes'],
        ['configuration', '/admin/settings/storefront'],
        ['fournisseurs', '/admin/fournisseurs'],
        ['expeditions', '/admin/expeditions'],
        ['assistant', '/admin/catalog-assistant'],
      ]) {
        await page.goto(path);
        await expect(
          page.getByRole('heading', { level: 1 }).first(),
        ).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        if (
          [
            'boutique',
            'administration',
            'produit',
            'catalogue',
            'nations',
          ].includes(name) &&
          [375, 1440].includes(width)
        ) {
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(
              [...document.images].map((image) => {
                image.loading = 'eager';
                return image.decode();
              }),
            );
          });
          await page.screenshot({
            path: info.outputPath(name + '-' + width + '.png'),
            fullPage: true,
          });
        }
      }
    },
  );
}
