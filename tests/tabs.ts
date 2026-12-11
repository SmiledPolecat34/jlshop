import { expect, type Page } from '@playwright/test';

export type TabName = 'Dispositions' | 'Presets' | 'Identité' | 'Fonctionnalités';

/** Ouvre un onglet de la configuration ; un clic avant l'activation de la page est rejoué. */
export async function openTab(page: Page, name: TabName) {
  const tab = page
    .getByRole('group', { name: 'Rubriques de la configuration' })
    .getByRole('button', { name, exact: true });
  await expect(async () => {
    await tab.click({ timeout: 2000 });
    await expect(tab).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
  }).toPass();
}
