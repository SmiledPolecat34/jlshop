import { expect, test } from '@playwright/test';
import { reviews } from '../src/commerce/store-content';

for (const width of [390, 1440]) {
  test(`les avis défilent et leur moyenne correspond aux notes à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const rail = page.getByRole('region', { name: 'Avis des supporters' });
    const summary = page.locator('.review-summary');
    const average = reviews.reduce((sum, review) => sum + review[3], 0) / reviews.length;
    await expect(summary.locator('strong')).toHaveText(average.toLocaleString('fr-FR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }));
    await expect(rail.locator('.review-card')).toHaveCount(reviews.length);
    for (const [index, review] of reviews.entries()) {
      await expect(rail.locator('.review-card').nth(index).getByRole('img', { name: review[3] + ' étoiles' })).toBeAttached();
    }
    await page.getByRole('button', { name: 'Avis suivants' }).click();
    await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Avis précédents' }).click();
    await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('les avis avancent dans le sens du pointeur placé au bord', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const rail = page.getByRole('region', { name: 'Avis des supporters' });
  await rail.scrollIntoViewIfNeeded();
  const box = (await rail.boundingBox())!;
  // La page doit être hydratée pour suivre la souris : on la rebouge jusque-là.
  let nudge = 0;
  await expect
    .poll(async () => {
      await page.mouse.move(box.x + box.width - 10 - (nudge++ % 2), box.y + box.height / 2);
      return rail.evaluate((element) => element.scrollLeft);
    })
    .toBeGreaterThan(50);
  const before = await rail.evaluate((element) => element.scrollLeft);
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeLessThan(before);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1000);
  const stopped = await rail.evaluate((element) => element.scrollLeft);
  await page.waitForTimeout(250);
  expect(Math.abs((await rail.evaluate((element) => element.scrollLeft)) - stopped)).toBeLessThanOrEqual(1);
  await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2);
  await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeGreaterThan(stopped + 30);
  await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2);
  const leftAt = await rail.evaluate((element) => element.scrollLeft);
  await page.waitForTimeout(400);
  expect(Math.abs((await rail.evaluate((element) => element.scrollLeft)) - leftAt)).toBeLessThanOrEqual(1);
});
