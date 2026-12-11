import { expect, test, type Page } from '@playwright/test';
import { openTab } from './tabs';

const admin = '/admin/settings/storefront?onglet=presets';
const shop = (page: Page) =>
  page.frameLocator('iframe[title="Aperçu ordinateur"]').locator('.storefront').first();
const modes = (page: Page) => page.getByRole('group', { name: 'Mode dont régler les couleurs' });
const link = (page: Page) => page.getByRole('button', { name: 'Lier les couleurs clair et sombre' });
const accent = (page: Page) => page.getByLabel('Couleur d’accent', { exact: true });
const mode = (page: Page, name: 'Clair' | 'Sombre') => modes(page).getByRole('button', { name });
const palette = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('jlshop-demo-v1')!).state.config.darkPalette);
const shownVars = (page: Page) =>
  shop(page).evaluate((element: HTMLElement) =>
    Object.fromEntries(
      ['--ink', '--accent', '--on-ink', '--accent-on-dark'].map((name) => [name, element.style.getPropertyValue(name)]),
    ),
  );

async function open(page: Page) {
  await page.goto(admin);
  await expect(shop(page)).toBeAttached({ timeout: 40_000 });
}

test('un seul bloc de couleurs : le choix Clair / Sombre change les valeurs et l’aperçu', async ({ page }) => {
  await open(page);
  await accent(page).fill('#2a7048');
  await expect(page.getByLabel('Couleur d’accent', { exact: true })).toHaveCount(1);
  await mode(page, 'Sombre').click();
  await expect(accent(page)).not.toHaveValue('#2a7048');
  await expect(page.frameLocator('iframe[title="Aperçu ordinateur"]').locator('html')).toHaveAttribute('data-theme', 'dark');
  // La lune / soleil de l’aperçu pilote le même choix.
  await shop(page).locator('.theme-toggle').first().dispatchEvent('click');
  await expect(mode(page, 'Clair')).toHaveAttribute('aria-pressed', 'true');
  await expect(accent(page)).toHaveValue('#2a7048');
});

test('couleurs liées : un changement vaut pour les deux modes', async ({ page }) => {
  await open(page);
  await expect(link(page)).toHaveAttribute('aria-pressed', 'true');
  await mode(page, 'Sombre').click();
  await accent(page).fill('#88cc99');
  expect((await palette(page)).accent).toBe('');
  await mode(page, 'Clair').click();
  await expect(accent(page)).not.toHaveValue('#3d7fad');
});

test('couleurs distinctes : chaque mode garde les siennes, et l’aperçu suit', async ({ page }) => {
  await open(page);
  await link(page).click();
  await expect(link(page)).toHaveAttribute('aria-pressed', 'false');
  await mode(page, 'Sombre').click();
  await accent(page).fill('#d8b377');
  await mode(page, 'Clair').click();
  await accent(page).fill('#2a7048');
  await mode(page, 'Sombre').click();
  await expect(accent(page)).toHaveValue('#d8b377');
  // Relier : le sombre suit de nouveau le clair, y compris dans l’aperçu.
  const distinct = await shownVars(page);
  await link(page).click();
  expect((await palette(page)).accent).toBe('');
  await expect.poll(() => shownVars(page)).not.toEqual(distinct);
});

test('après des changements, l’aperçu montre les mêmes couleurs qu’une page rechargée', async ({ page }) => {
  await open(page);
  await mode(page, 'Sombre').click();
  await accent(page).fill('#88cc99');
  await openTab(page, 'Dispositions');
  await page.getByRole('radio', { name: 'Collections en avant' }).check();
  await page.getByRole('button', { name: 'Appliquer la disposition' }).click();
  await page.getByRole('button', { name: 'Enregistrer la configuration' }).click();
  await openTab(page, 'Presets');
  await mode(page, 'Clair').click();
  await mode(page, 'Sombre').click();
  await page.waitForTimeout(1200);
  const live = await shownVars(page);
  await open(page);
  await mode(page, 'Sombre').click();
  await expect.poll(() => shownVars(page)).toEqual(live);
});

test('palette sur mesure : code hexadécimal, formats, clavier et fermeture', async ({ page }) => {
  await open(page);
  await expect(page.locator('input[type="color"]')).toHaveCount(0);
  const field = accent(page);
  await field.fill('2a7048');
  await field.blur();
  await expect(field).toHaveValue('#2a7048');
  // Un code incomplet n'est pas enregistré.
  await field.fill('#12');
  await field.blur();
  await expect(field).toHaveValue('#2a7048');
  const trigger = page.getByRole('button', { name: 'Ouvrir la palette : Couleur d’accent' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Palette : Couleur d’accent' });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByLabel('Code hexadécimal')).toHaveValue('#2a7048');
  await dialog.getByLabel('Code hexadécimal').fill('#ff8800');
  await expect(field).toHaveValue('#ff8800');
  await dialog.getByRole('button', { name: 'RVB' }).click();
  await expect(dialog.getByLabel('Vert')).toHaveValue('136');
  await dialog.getByLabel('Vert').fill('0');
  await expect(field).toHaveValue('#ff0000');
  await dialog.getByRole('slider', { name: /Saturation et luminosité/ }).press('Shift+ArrowDown');
  await expect(field).toHaveValue('#e60000');
  await dialog.getByRole('button', { name: 'Choisir #FFFFFF' }).click();
  await expect(field).toHaveValue('#ffffff');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('les fonds du mode clair se règlent, dans une zone délimitée', async ({ page }) => {
  await open(page);
  const background = page.getByLabel('Fond de la page', { exact: true });
  await expect(background).toBeEnabled();
  await background.fill('#fdf3e1');
  await background.blur();
  await expect(background).toHaveValue('#fdf3e1');
  const body = page.frameLocator('iframe[title="Aperçu ordinateur"]').locator('body');
  await expect(body).toHaveCSS('background-color', 'rgb(253, 243, 225)');
  // Un fond foncé est ramené dans la zone claire.
  await background.fill('#203040');
  await background.blur();
  await expect(background).not.toHaveValue('#203040');
  await page.getByRole('button', { name: 'Ouvrir la palette : Fond de la page' }).click();
  const dialog = page.getByRole('dialog', { name: 'Palette : Fond de la page' });
  await expect(dialog).toContainText('seuls les fonds clairs');
  await expect(dialog.getByRole('button', { name: 'Choisir #000000' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // En sombre, la zone est inversée et le réglage clair reste intact.
  const light = await background.inputValue();
  await mode(page, 'Sombre').click();
  await background.fill('#ffeecc');
  await background.blur();
  await expect(background).not.toHaveValue('#ffeecc');
  await mode(page, 'Clair').click();
  await expect(background).toHaveValue(light);
});
