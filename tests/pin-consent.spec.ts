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

test('l’accès CMS a disparu du site', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.locator('#admin-navigation')).toBeVisible();
  await expect(page.getByRole('link', { name: /CMS/ })).toHaveCount(0);
  const response = await page.goto('/admin/acces-cms');
  expect(response?.status()).toBe(404);
});
