import { expect, test } from '@playwright/test';

// Avec de vraies barres de défilement, comme sur un ordinateur.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const widths = [320, 375, 768, 1051, 1280, 1920];
const routes = [
  '', 'catalogue', 'catalogue?collection=R%C3%A9tro', 'panier', 'commande', 'suivi', 'favoris',
  'guide-des-tailles', 'livraison-retours', 'cookies', 'contact', 'chat', 'compte', 'produit/psg-domicile',
  'admin', 'admin/commandes', 'admin/produits', 'admin/expeditions', 'admin/messages', 'admin/stats',
  'admin/settings/storefront',
];

for (const route of routes) {
  test(`pas de défilement horizontal : /${route}`, async ({ page }) => {
    await page.goto('/' + route);
    await expect(page.locator('h1, h2').first()).toBeAttached();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(
          () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
          { message: width + ' px' },
        )
        .toBeLessThanOrEqual(0);
    }
  });
}

test('le dernier panneau de championnat reste dans l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/catalogue?collection=R%C3%A9tro');
  const items = page.locator('.league-item:has(.league-panel)');
  const last = items.last();
  await last.hover();
  const panel = last.locator('.league-panel');
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
});

for (const width of [375, 1280, 1920]) {
  test(`l’assistant ne mord pas sur le pied de page à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.locator('.footer-grid')).toBeAttached();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // Sur mobile, le bouton se range en descendant : on remonte d'un cran.
    await page.mouse.wheel(0, -20);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const button = document.querySelector('.assistant-launcher')!.getBoundingClientRect();
          return [...document.querySelectorAll('.footer-grid h2, .footer-grid a, .footer-grid input, .footer-grid button')]
            .map((element) => element.getBoundingClientRect())
            .filter((box) => box.left < button.right && box.right > button.left && box.top < button.bottom && box.bottom > button.top)
            .length;
        }),
      )
      .toBe(0);
  });
}
