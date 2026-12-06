/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// GitHub Pages serves the page from /<repo name>/, so the built files need that base.
// Locally (dev server, tests) the page runs from /.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/paddock-test1/' : '/',
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
}));
