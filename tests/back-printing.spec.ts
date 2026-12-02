import { expect, test } from '@playwright/test';

const products = [
  ['france-entrainement', true],
  ['france-domicile', false],
  ['kit-enfant-equipe-de-france-domicile', false],
  ['retro-france-domicile-1998', false],
  ['kit-bebes-equipe-de-france', false],
  ['avant-match-equipe-de-france-jacquemus', true],
] as const;

for (const [id, printedName] of products) {
  test(`flocage au dos : ${id}`, async ({ page }) => {
    await page.goto('/produit/' + id);
    const banner = page.getByRole('region', { name: /Vos choix sur les cookies/ });
    await banner.getByRole('button', { name: 'Tout refuser' }).click();
    // Les libellés des options sont lus dans le formulaire de personnalisation.
    await page.getByRole('checkbox', { name: /nom/i }).first().check();
    await page.getByRole('checkbox', { name: /numéro/i }).first().check();
    const overlay = page.locator('.flock-overlay');
    await expect(overlay).toBeVisible();
    await expect(overlay.locator('text')).toHaveCount(printedName ? 1 : 2);
    await expect(overlay).toContainText('10');
    if (printedName) await expect(overlay).not.toContainText('VOTRE NOM');
    await expect(page.locator('.gallery-count')).toHaveText(/2\s*\//);
    await page.locator('.gallery-photo').screenshot({ path: `test-results/flocage-${id}.png` });
  });
}
