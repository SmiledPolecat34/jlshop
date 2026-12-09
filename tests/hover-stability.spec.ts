import { expect, test, type Locator, type Page } from '@playwright/test';

async function stableAtEdge(page: Page, link: Locator) {
  await expect(link).toBeVisible();
  const box = await link.boundingBox();
  expect(box).not.toBeNull();
  const { x, y, width, height } = box!;
  await page.mouse.move(x - 4, y + height / 2);
  await page.mouse.move(x + width - 1, y + height / 2);
  const samples = await page.evaluate(async () => {
    const points: Array<{ target: string | null; x: number; width: number }> = [];
    for (let index = 0; index < 30; index++) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const hovered = document.querySelector<HTMLElement>('.league-item > a:hover, .mega-item > a:hover');
      const rect = hovered?.getBoundingClientRect();
      points.push({
        target: hovered?.textContent?.trim() ?? null,
        x: rect?.x ?? -1,
        width: rect?.width ?? -1,
      });
    }
    return points;
  });
  const title = (await link.textContent())?.trim();
  expect(samples.map((sample) => sample.target), 'cible survolée pour « ' + title + ' »').toEqual(samples.map(() => title));
  expect(samples.every((sample) => Math.abs(sample.x - x) < 0.5 && Math.abs(sample.width - width) < 0.5)).toBe(true);
}

test('les menus restent stables aux frontières des boutons et vers leurs panneaux', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/catalogue');
  for (const selector of ['.mega-item', '.league-item']) {
    const entries = page.locator(selector).filter({ has: page.locator('a') });
    for (let index = 0; index < await entries.count(); index++) {
      const entry = entries.nth(index);
      const link = entry.locator(':scope > a');
      // Repart d'un état neutre : le panneau de l'entrée précédente peut encore
      // recouvrir la ligne suivante tant que la souris le survole.
      await page.mouse.move(720, 890);
      await page.waitForTimeout(400);
      await stableAtEdge(page, link);
      const panel = entry.locator(':scope > .mega-panel, :scope > .league-panel');
      if (await panel.count()) {
        await expect(panel).toBeVisible();
        const anchor = (await link.boundingBox())!;
        const bounds = (await panel.boundingBox())!;
        await page.mouse.move(
          Math.max(bounds.x + 20, Math.min(anchor.x + anchor.width / 2, bounds.x + bounds.width - 20)),
          bounds.y + 8,
          { steps: 12 },
        );
        await expect(panel).toBeVisible();
      }
    }
  }
});

test('les menus principaux restent accessibles au clavier', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/catalogue');
  const clubs = page.locator('.mega-item > a').filter({ hasText: 'Clubs' });
  await clubs.focus();
  await expect(clubs.locator('..').locator('.mega-panel')).toBeVisible();
});
