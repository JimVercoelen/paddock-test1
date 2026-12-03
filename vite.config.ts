import { configDefaults, defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    // The checks through the screens in e2e/ run with Playwright (npm run test:e2e), not here.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
