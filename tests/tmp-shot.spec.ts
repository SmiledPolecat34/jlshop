import { test } from '@playwright/test';
test('shot', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.goto('/admin/acces-cms');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'C:/Users/versa/AppData/Local/Temp/claude/761c5b815e2ab177/84920be6-09f6-4e5b-b4d9-f87cad13cf50/scratchpad/cms.png' });
});
