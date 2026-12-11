import { expect, test, type Page } from '@playwright/test';
import { openTab } from './tabs';

const admin = '/admin/settings/storefront?onglet=presets';
const accent = (page: Page) => page.getByLabel('Couleur d’accent', { exact: true });
/** Ouvre la configuration et attend que la page réagisse (aperçu dessiné). */
async function openSettings(page: Page) {
  await page.goto(admin);
  await expect(
    page.frameLocator('iframe[title^="Aperçu"]').locator('.storefront').first(),
  ).toBeAttached({ timeout: 30_000 });
}
const stored = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('jlshop-demo-v1') ?? 'null')?.state.config,
  );

test('une couleur est enregistrée dès son choix, même sans « Enregistrer »', async ({ page }) => {
  await openSettings(page);
  await accent(page).fill('#aa2255');
  await expect.poll(async () => (await stored(page))?.accent).toBe('#aa2255');
  // Verrouillage ou fermeture : la page repart de zéro.
  await page.goto('/pin');
  await page.goto(admin);
  await expect(accent(page)).toHaveValue('#aa2255');
  await page.goto('/');
  await expect(page.locator('.storefront')).toHaveCSS('--accent', '#aa2255');
});

test('le thème jour / nuit choisi par le visiteur survit au verrouillage', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
  await page.goto('/pin');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('un réglage pas encore enregistré survit au rechargement', async ({ page }) => {
  await openSettings(page);
  await openTab(page, 'Identité');
  await page.getByLabel('Nom de la boutique', { exact: true }).fill('Brouillon conservé');
  await page.reload();
  await expect(page.getByLabel('Nom de la boutique', { exact: true })).toHaveValue('Brouillon conservé');
  await expect(page.getByRole('button', { name: 'Enregistrer la configuration' })).toBeVisible();
});

test('un onglet resté ouvert n’écrase pas les couleurs choisies ailleurs', async ({ page, context }) => {
  await page.goto('/catalogue');
  const other = await context.newPage();
  await openSettings(other);
  await accent(other).fill('#aa2255');
  await expect.poll(async () => (await stored(other))?.accent).toBe('#aa2255');
  await expect(page.locator('.storefront')).toHaveCSS('--accent', '#aa2255');
  await page.getByRole('button', { name: /favoris/i }).first().click();
  expect((await stored(page))?.accent).toBe('#aa2255');
});

test('effacer les données locales conserve les réglages de la boutique', async ({ page }) => {
  await openSettings(page);
  await accent(page).fill('#aa2255');
  await expect.poll(async () => (await stored(page))?.accent).toBe('#aa2255');
  await page.goto('/cookies');
  const confirm = page.getByRole('button', { name: 'Oui, tout effacer' });
  // Le premier clic peut précéder l’activation de la page.
  await expect(async () => {
    await page.getByRole('button', { name: /Effacer mes données/ }).click({ timeout: 1000 });
    await expect(confirm).toBeVisible({ timeout: 1000 });
  }).toPass();
  await confirm.click();
  await page.waitForLoadState('load');
  await expect.poll(async () => (await stored(page))?.accent).toBe('#aa2255');
});

test('un preset enregistré survit aux rechargements et se réimporte', async ({ page }) => {
  await openSettings(page);
  await accent(page).fill('#aa2255');
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByLabel('Nom du preset').fill('Collection été');
  await page.getByRole('button', { name: 'Enregistrer ce preset' }).click();
  const presetNames = () =>
    page.evaluate(() =>
      (JSON.parse(localStorage.getItem('jlshop-demo-v1')!).state.presets as { name: string }[]).map((p) => p.name),
    );
  for (const route of ['/', '/produit/france-domicile', '/chat', admin]) await page.goto(route);
  expect(await presetNames()).toEqual(['Collection été']);

  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les presets' }).click();
  const file = await (await download).path();
  await page.evaluate(() => localStorage.clear());
  await openSettings(page);
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByLabel('Importer des presets').setInputFiles(file);
  await expect(page.getByText('Presets importés.')).toBeVisible();
  expect(await presetNames()).toEqual(['Collection été']);
});
