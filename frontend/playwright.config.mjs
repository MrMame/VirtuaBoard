// ========================================================================================
//  Beschreibung:
//
//  - Browser-Tests gegen das gebaute Frontend (npm run test:e2e). Startet nur den Webserver
//    des Frontends, kein PocketBase.
//========================================================================================

import { defineConfig, devices } from '@playwright/test';

// Eigener Port, damit die Tests neben npm start und npm run dev laufen können.
const PORT = 4300;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.mjs',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node server/web-server.mjs',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}`,
  },
});
