import { defineConfig, devices } from '@playwright/test';

const port = 3210;
const baseURL = 'http://localhost:' + port;
export default defineConfig({
  testDir: './tests',
  use: { ...devices['Desktop Chrome'], baseURL, trace: 'retain-on-failure' },
  workers: 1,
  webServer: {
    command: 'node node_modules/next/dist/bin/next dev -p ' + port,
    // Le verrou PIN est désactivé pour ce serveur de test (jamais en production).
    env: { JLSHOP_PLAYWRIGHT_SERVER: '1', SITE_PIN_DISABLED: '1' },
    url: baseURL,
    timeout: 120_000,
  },
});
