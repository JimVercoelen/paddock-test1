import { defineConfig } from '@playwright/test';

const url = `http://localhost:${process.env.PORT || 5173}`;

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: url },
  webServer: { command: 'node server.mjs', url, reuseExistingServer: true },
});
