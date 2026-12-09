import { expect, test } from '@playwright/test';

test('les actions de configuration suivent les modifications et le zoom reste centré', async ({ page }) => {
  await page.goto('/admin/settings/storefront');
  const save = page.getByRole('button', { name: 'Enregistrer la configuration', exact: true });
  await expect(save).toHaveCount(0);
  await page.getByLabel('Nom de la boutique', { exact: true }).fill('Boutique test');
  await expect(save).toBeVisible();
  const zoom = page.getByRole('button', { name: 'Agrandir l’aperçu', exact: true });
  const saveBox = (await save.boundingBox())!;
  const zoomBox = (await zoom.boundingBox())!;
  expect(saveBox.x + saveBox.width).toBeLessThan(zoomBox.x);
  await zoom.click();
  const dialog = page.getByRole('dialog', { name: 'Aperçu agrandi de la boutique' });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(box.height).toBeLessThan(viewport.height);
  await dialog.getByRole('button', { name: 'Enregistrer la configuration', exact: true }).click();
  await expect(save).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(zoom).toBeFocused();
  await page.reload();
  await expect(page.getByLabel('Nom de la boutique', { exact: true })).toHaveValue('Boutique test');
});

test('la sélection des pages CMS persiste, filtre le menu et bloque les liens directs', async ({ page }) => {
  await page.goto('/admin/acces-cms');
  const messages = page.getByRole('checkbox', { name: 'Messages', exact: true });
  await expect(messages).toBeChecked();
  await messages.uncheck();
  await expect(page.locator('#admin-navigation').getByRole('link', { name: 'Messages', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(messages).not.toBeChecked();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le manifeste' }).click();
  const download = await downloadPromise;
  const stream = (await download.createReadStream())!;
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const manifest = JSON.parse(Buffer.concat(chunks).toString());
  expect(manifest.adminPages.some((entry: { path: string }) => entry.path === '/admin/messages')).toBe(false);
  await page.goto('/admin/messages');
  await expect(page.getByRole('heading', { name: 'Page non incluse dans le CMS' })).toBeVisible();
  await page.getByRole('link', { name: 'Gérer les pages du CMS' }).click();
  await messages.check();
  await expect(page.locator('#admin-navigation').getByRole('link', { name: 'Messages', exact: true })).toBeVisible();
});

test('le point vert pulse et respecte la réduction des animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/chat');
  const dot = page.locator('.chat-status i');
  await expect(dot).toBeVisible();
  await expect.poll(() => dot.evaluate((element) => getComputedStyle(element, '::after').animationName))
    .toBe('chat-presence-pulse');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => dot.evaluate((element) => getComputedStyle(element, '::after').animationName))
    .toBe('none');
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 600 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`aperçu et pages sans débordement à ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/admin/settings/storefront');
    const panel = page.locator('.store-preview');
    for (const device of ['Ordinateur', 'Tablette', 'Mobile']) {
      await panel.getByRole('button', { name: device, exact: true }).click();
      for (const orientation of device === 'Ordinateur' ? [null] : ['Portrait', 'Paysage']) {
        if (orientation) await panel.getByRole('button', { name: orientation, exact: true }).click();
        await expect.poll(async () => panel.evaluate((element) => {
          const stage = element.querySelector('.preview-stage')!.getBoundingClientRect();
          const frame = element.querySelector('.preview-device')!.getBoundingClientRect();
          return frame.height > 50 && frame.bottom <= stage.bottom + 1 && frame.width <= stage.width + 1;
        })).toBe(true);
      }
    }
    await panel.scrollIntoViewIfNeeded();
    await panel.screenshot({ path: `test-results/preview-${viewport.width}.png` });

    await page.goto('/admin/acces-cms');
    await expect(page.getByRole('heading', { name: 'Accès CMS', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/cms-${viewport.width}.png`, fullPage: true });

    await page.goto('/produit/psg-domicile');
    const image = page.locator('.detail-image');
    await expect(image).toBeVisible();
    const box = (await image.boundingBox())!;
    expect(box.height).toBeLessThan(viewport.height);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/product-${viewport.width}.png` });
  });
}
