import { expect, test } from '@playwright/test';

// Ces tests partent d'un navigateur vierge : aucun choix de cookies enregistré.
test.use({ storageState: { cookies: [], origins: [] } });

test('le code PIN affiche un chiffre puis un point, sans chevauchement', async ({ page }) => {
  await page.goto('/pin');
  const first = page.locator('.pin-slot').first();
  await page.getByLabel('Chiffre 1 sur 10').fill('7');
  await expect(first).toHaveClass(/is-shown/);
  await expect(first.locator('.pin-dot')).toHaveCSS('opacity', '0');
  await expect(first).not.toHaveClass(/is-shown/, { timeout: 8000 });
  await expect(first.locator('.pin-dot')).toHaveCSS('opacity', '1');
});

test('le bandeau cookies refuse par défaut et mémorise le choix', async ({ page }) => {
  await page.goto('/');
  const banner = page.getByRole('region', { name: /Vos choix sur les cookies/ });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Personnaliser' }).click();
  await expect(banner.getByRole('checkbox', { name: /Mesure d’audience/ })).not.toBeChecked();
  await expect(banner.getByRole('checkbox', { name: /Données marketing/ })).not.toBeChecked();
  await banner.getByRole('checkbox', { name: /Données marketing/ }).check();
  await banner.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await expect(banner).toHaveCount(0);
  const cookie = (await page.context().cookies()).find((item) => item.name === 'jl_consent');
  expect(JSON.parse(decodeURIComponent(cookie!.value))).toEqual({ a: 0, m: 1 });
  await page.reload();
  await expect(banner).toHaveCount(0);
  await page.goto('/cookies#gerer');
  await page.getByRole('button', { name: 'Retirer mon consentement' }).click();
  await expect(banner).toBeVisible();
});

test('aucun événement marketing sans consentement', async ({ page }) => {
  await page.goto('/catalogue');
  expect(await page.evaluate(() => localStorage.getItem('jlshop-marketing-events-v1'))).toBeNull();
  await page.getByRole('button', { name: 'Tout accepter' }).click();
  await page.goto('/catalogue?tri=nouveau');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('jlshop-marketing-events-v1')))
    .toContain('/catalogue');
});

test('l’agence coupe le CMS du client, qui peut demander la réactivation', async ({ page }) => {
  await page.goto('/admin/acces-cms');
  const toggle = page.getByRole('switch', { name: /Activer le CMS chez le client/ });
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await page.goto('/admin/commandes');
  await expect(page.getByRole('heading', { name: 'CMS désactivé' })).toBeVisible();
  await page.getByRole('button', { name: 'Demander l’activation' }).click();
  await expect(page.getByRole('button', { name: 'Demande envoyée' })).toBeDisabled();
  await page.goto('/admin/acces-cms');
  await expect(page.getByText('Demande d’activation du client')).toBeVisible();
  await expect(page.getByText(/1 demande\(s\) du client/)).toBeVisible();
  await page.getByRole('switch', { name: /Activer le CMS chez le client/ }).check();
  await page.goto('/admin/commandes');
  await expect(page.getByRole('heading', { name: 'CMS désactivé' })).toHaveCount(0);
});

test('la mise en ligne valide le dépôt GitHub et exporte le manifeste', async ({ page }) => {
  await page.goto('/admin/acces-cms');
  await page.getByLabel('Dépôt GitHub').fill('https://exemple.fr/pas-github');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.locator('.cms-error')).toContainText('https://github.com/');
  await page.getByLabel('Adresse du site en ligne').fill('https://boutique.exemple.fr');
  await page.getByLabel('Dépôt GitHub').fill('https://github.com/agence/boutique-client');
  await page.getByLabel('Nom d’utilisateur GitHub').fill('client-dev');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('agence/boutique-client')).toBeVisible();
  await expect(page.locator('.cms-link code')).toHaveText('https://boutique.exemple.fr/admin');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le manifeste' }).click();
  expect((await download).suggestedFilename()).toBe('cms-manifest.json');
});

test('une seule case PIN est active et son curseur clignote', async ({ page }) => {
  await page.goto('/pin');
  await page.getByLabel('Chiffre 4 sur 10').click();
  const active = page.locator('.pin-slot:focus-within');
  await expect(active).toHaveCount(1);
  await expect(page.locator('.pin-slot').nth(3)).toHaveCSS('border-top-color', 'rgba(140, 200, 255, 0.95)');
  await expect(page.locator('.pin-slot').first()).not.toHaveCSS('border-top-color', 'rgba(140, 200, 255, 0.95)');
  const animation = await page.locator('.pin-slot').nth(3).evaluate((el) => getComputedStyle(el, '::after').animationName);
  expect(animation).toBe('pin-caret');
});

test('la formule règle les pages du CMS et le thème est mémorisé', async ({ page }) => {
  await page.goto('/admin/acces-cms');
  const plan = page.getByRole('group', { name: 'Formule' });
  const pageBox = (name: string) => page.getByRole('checkbox', { name, exact: true });
  await expect(plan.getByRole('radio', { name: 'Premium' })).toBeChecked();
  await expect(pageBox('Configuration boutique')).toBeChecked();

  await plan.getByRole('radio', { name: 'Standard +', exact: true }).click();
  await expect(pageBox('Configuration boutique')).not.toBeChecked();
  await expect(pageBox('Commandes')).toBeChecked();
  await expect(page.getByRole('switch', { name: /Activer le CMS chez le client/ })).toBeChecked();

  await plan.getByRole('radio', { name: 'Standard', exact: true }).click();
  await expect(pageBox('Commandes')).not.toBeChecked();
  await expect(page.getByRole('switch', { name: /Activer le CMS chez le client/ })).not.toBeChecked();

  await page.getByRole('group', { name: 'Thème du site' }).getByRole('radio', { name: 'Coiffure' }).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Coiffure' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Standard', exact: true })).toBeChecked();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le manifeste' }).click();
  const file = await (await download).createReadStream();
  let text = '';
  for await (const chunk of file) text += chunk;
  const manifest = JSON.parse(text);
  expect(manifest).toMatchObject({ theme: 'coiffure', plan: 'standard', includesCms: false, adminPages: [] });
});
